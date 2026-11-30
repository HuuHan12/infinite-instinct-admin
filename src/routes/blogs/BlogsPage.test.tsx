import { AuthProvider } from "@/contexts/AuthContext";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/component/ui/tooltip";
import { computeReadingMinutes } from "@/mocks/blogs";
import BlogsPage from "@/routes/blogs/BlogsPage";
import { blogsService } from "@/services/blogsService";

function renderBlogsPage() {
  return render(
    <TooltipProvider>
      <AuthProvider><MemoryRouter>
        <BlogsPage />
      </MemoryRouter></AuthProvider>
    </TooltipProvider>
  );
}

describe("BlogsPage list, preview safety, moderation workflow & sync", () => {
  beforeEach(() => {
    blogsService.resetMockStore();
  });

  it("computes reading time consistently and renders dynamic counts, pagination, search & clear filter", async () => {
    expect(computeReadingMinutes("")).toBe(0);
    expect(computeReadingMinutes("word ".repeat(200))).toBe(2);

    const user = userEvent.setup();
    renderBlogsPage();

    expect(await screen.findByText("11 bài viết")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Chờ duyệt\s*6/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Đã đăng\s*3/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Đã ẩn\s*2/i })).toBeInTheDocument();
    expect(screen.getByText("1–5 / 6")).toBeInTheDocument();

    // Search by author
    const searchInput = screen.getByLabelText("Tìm bài viết");
    await user.type(searchInput, "bao.tran");
    expect(screen.getByText("1–1 / 1")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: "Ăn gì ở chợ đêm Phú Quốc với 300.000 đ",
      })
    ).toBeInTheDocument();

    // Not found + Clear filter
    await user.clear(searchInput);
    await user.type(searchInput, "khong-ton-tai-abc");
    expect(
      screen.getByText("Không tìm thấy bài viết phù hợp")
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Xóa lọc" })[0]);
    expect(screen.getByText("1–5 / 6")).toBeInTheDocument();
  });

  it("renders HTML-like text safely without script injection, handles empty content & missing cover", async () => {
    const user = userEvent.setup();
    renderBlogsPage();

    await screen.findByText("11 bài viết");

    // Click Fansipan post containing literal <script>alert('xss')</script>
    await user.click(
      screen.getByRole("button", { name: "Kinh nghiệm leo Fansipan bằng đường bộ" })
    );
    expect(document.querySelector("script")).toBeNull();
    expect(screen.getByText(/<script>alert\('xss'\)<\/script>/)).toBeInTheDocument();

    // Click Mộc Châu post with empty content and no cover image
    await user.click(
      screen.getByRole("button", { name: "Review homestay Mộc Châu dịp cuối tuần" })
    );
    expect(screen.getByText("Bài viết chưa có ảnh bìa")).toBeInTheDocument();
    expect(screen.getByText("Bài viết chưa có nội dung.")).toBeInTheDocument();
    expect(screen.getByText("0 phút đọc")).toBeInTheDocument();
  });

  it("approves pending post with confirmation, updates counts, and notifies tab mismatch", async () => {
    const user = userEvent.setup();
    renderBlogsPage();

    await screen.findByText("11 bài viết");

    await user.click(screen.getByRole("button", { name: "Duyệt đăng" }));
    const confirmDialog = screen.getByRole("dialog", {
      name: /Xác nhận duyệt đăng bài viết\?/i,
    });
    expect(
      within(confirmDialog).getByText(/thao tác demo — không công khai bài viết thật/i)
    ).toBeInTheDocument();
    await user.click(
      within(confirmDialog).getByRole("button", { name: "Xác nhận duyệt đăng" })
    );

    expect(
      await screen.findByRole("tab", { name: /Chờ duyệt\s*5/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Đã đăng\s*4/i })).toBeInTheDocument();
    expect(
      screen.getByText(/đã chuyển sang "Đã đăng" và không còn nằm trong tab "Chờ duyệt"/i)
    ).toBeInTheDocument();

    // Switch to "Đã đăng" tab -> approved post has publish timestamp
    await user.click(screen.getByRole("tab", { name: /Đã đăng\s*4/i }));
    await user.click(
      screen.getByRole("button", {
        name: "3 ngày 2 đêm ở Hà Giang mùa hoa tam giác mạch",
      })
    );
    expect(screen.getByText(/Xuất bản 30\/11\/2026/i)).toBeInTheDocument();
  });

  it("requires reason to hide, preserves form on error, and reconsiders hidden post back to pending", async () => {
    const user = userEvent.setup();
    renderBlogsPage();

    await screen.findByText("11 bài viết");

    await user.click(screen.getByRole("button", { name: "Ẩn / Từ chối" }));
    const hideDialog = screen.getByRole("dialog", {
      name: /Ẩn \/ Từ chối bài viết\?/i,
    });

    // Empty reason blocked
    await user.click(
      within(hideDialog).getByRole("button", { name: "Xác nhận ẩn bài" })
    );
    expect(
      within(hideDialog).getByText("Vui lòng nhập lý do ẩn/từ chối bài viết.")
    ).toBeInTheDocument();

    // Fill reason & internal note, simulate error -> preserved -> retry succeeds
    await user.type(
      within(hideDialog).getByLabelText(/Lý do ẩn \/ từ chối/i),
      "Thiếu nguồn ảnh xác thực."
    );
    await user.type(
      within(hideDialog).getByLabelText(/Ghi chú nội bộ/i),
      "Ghi chú riêng cho BTV."
    );

    const hideSpy = vi
      .spyOn(blogsService, "hidePost")
      .mockRejectedValueOnce(new Error("Lỗi ẩn bài mô phỏng"));
    await user.click(
      within(hideDialog).getByRole("button", { name: "Xác nhận ẩn bài" })
    );
    expect(
      await within(hideDialog).findByText("Lỗi ẩn bài mô phỏng")
    ).toBeInTheDocument();
    expect(
      within(hideDialog).getByLabelText(/Lý do ẩn \/ từ chối/i)
    ).toHaveValue("Thiếu nguồn ảnh xác thực.");

    hideSpy.mockRestore();
    await user.click(
      within(hideDialog).getByRole("button", { name: "Xác nhận ẩn bài" })
    );

    expect(
      await screen.findByRole("tab", { name: /Đã ẩn\s*3/i })
    ).toBeInTheDocument();

    // Switch to "Đã ẩn" tab and reconsider -> moves to "Chờ duyệt" (not published!)
    await user.click(screen.getByRole("tab", { name: /Đã ẩn\s*3/i }));
    await user.click(
      screen.getByRole("button", {
        name: "3 ngày 2 đêm ở Hà Giang mùa hoa tam giác mạch",
      })
    );
    expect(screen.getByText("Thiếu nguồn ảnh xác thực.")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /Xét lại \(đưa về Chờ duyệt\)/i })
    );
    const reconsiderDialog = screen.getByRole("dialog", {
      name: /Chuyển bài viết về Chờ duyệt\?/i,
    });
    await user.click(
      within(reconsiderDialog).getByRole("button", { name: "Đưa về Chờ duyệt" })
    );

    expect(
      await screen.findByRole("tab", { name: /Chờ duyệt\s*6/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Đã ẩn\s*2/i })).toBeInTheDocument();
  });

  it("warns on unsaved internal note and recovers from load error", async () => {
    const user = userEvent.setup();
    const spy = vi
      .spyOn(blogsService, "getPosts")
      .mockRejectedValueOnce(new Error("Lỗi tải blog mô phỏng"));

    renderBlogsPage();
    expect(
      await screen.findByText("Không thể tải danh sách bài viết")
    ).toBeInTheDocument();

    spy.mockRestore();
    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("11 bài viết")).toBeInTheDocument();

    const noteInput = screen.getByLabelText("Ghi chú nội bộ");
    await user.type(noteInput, "Ghi chú nháp");
    await user.click(
      screen.getByRole("button", {
        name: "Ăn gì ở chợ đêm Phú Quốc với 300.000 đ",
      })
    );
    const guardDialog = screen.getByRole("dialog", {
      name: /Bạn có ghi chú nội bộ chưa lưu/i,
    });
    await user.click(
      within(guardDialog).getByRole("button", { name: "Ở lại" })
    );
    expect(noteInput).toHaveValue("Ghi chú nháp");
  });
});
