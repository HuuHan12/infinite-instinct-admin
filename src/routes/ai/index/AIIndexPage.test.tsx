import { AuthProvider } from "@/contexts/AuthContext";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/component/ui/tooltip";
import AIIndexPage from "@/routes/ai/index/AIIndexPage";
import { aiIndexService } from "@/services/aiIndexService";
import type { SearchPlaygroundResponse } from "@/types/aiIndex";

function renderAIIndex() {
  return render(
    <TooltipProvider>
      <AuthProvider><MemoryRouter>
        <AIIndexPage />
      </MemoryRouter></AuthProvider>
    </TooltipProvider>
  );
}

describe("AIIndexPage status, playground, intersection, stale guard & reindex", () => {
  afterEach(() => { vi.restoreAllMocks(); });
  beforeEach(() => {
    aiIndexService.resetMockStore();
  });

  it("prefills an evaluation query without automatically searching", async () => {
    const search = vi.spyOn(aiIndexService, "searchPlayground");
    render(<TooltipProvider><AuthProvider><MemoryRouter initialEntries={["/admin/ai/index?from=eval&query=Hoi+An&scope=hotels&topK=5"]}><AIIndexPage /></MemoryRouter></AuthProvider></TooltipProvider>);
    await screen.findByText("1.172 địa điểm · 642 khách sạn");
    expect(screen.getByLabelText("Truy vấn")).toHaveValue("Hoi An");
    expect(search).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Tìm thử" }));
    await waitFor(() => expect(search).toHaveBeenCalledWith(expect.objectContaining({ query: "Hoi An", scope: "hotels", topK: 5 })));
    search.mockRestore();
  });

  it("renders status bar from mock store, opens pending drawer, and runs initial search", async () => {
    const user = userEvent.setup();
    renderAIIndex();

    expect(
      await screen.findByText("1.172 địa điểm · 642 khách sạn")
    ).toBeInTheDocument();
    expect(screen.getByText("Hoạt động (mô phỏng)")).toBeInTheDocument();

    // Open pending changes drawer
    await user.click(await screen.findByRole("button", { name: "Xem" }));
    const drawer = screen.getByRole("dialog", {
      name: /Danh sách thay đổi chờ cập nhật chỉ mục/i,
    });
    expect(within(drawer).getByText("Thay đổi chờ cập nhật (12)")).toBeInTheDocument();
    await user.click(
      within(drawer).getByRole("button", { name: "Đóng danh sách thay đổi chờ" })
    );

    // Initial search results rendered across columns with ID-intersection badges
    expect((await screen.findAllByText("Cà phê Hồ Xuân Hương")).length).toBeGreaterThanOrEqual(
      1
    );
    expect(screen.getAllByText("Có ở cả 3 phương pháp").length).toBeGreaterThanOrEqual(1);
  });

  it("blocks empty query, shows dirty filter warning, and updates on new query", async () => {
    const user = userEvent.setup();
    renderAIIndex();

    await screen.findByText("1.172 địa điểm · 642 khách sạn");

    const input = screen.getByLabelText("Truy vấn");
    await user.clear(input);
    await user.type(input, "   ");
    await user.click(screen.getByRole("button", { name: "Tìm thử" }));
    expect(
      screen.getByText("Vui lòng nhập truy vấn trước khi tìm thử.")
    ).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, "Hội An");
    expect(
      screen.getByText(/Đã sửa bộ lọc — bấm Tìm thử để cập nhật kết quả/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tìm thử" }));
    expect((await screen.findAllByText("Phố cổ Hội An")).length).toBeGreaterThanOrEqual(1);
  });

  it("discards stale slower search response when a newer search finishes first", async () => {
    const user = userEvent.setup();
    let resolveSlow!: (res: SearchPlaygroundResponse) => void;
    const slowPromise = new Promise<SearchPlaygroundResponse>((resolve) => {
      resolveSlow = resolve;
    });

    const spy = vi.spyOn(aiIndexService, "searchPlayground");
    renderAIIndex();
    await screen.findAllByText("Cà phê Hồ Xuân Hương");

    // 1st manual search: slow
    spy.mockReturnValueOnce(slowPromise);
    const input = screen.getByLabelText("Truy vấn");
    await user.clear(input);
    await user.type(input, "Truy vấn cũ chậm");
    await user.click(screen.getByRole("button", { name: "Tìm thử" }));

    // 2nd manual search: fast (uses real impl)
    await user.clear(input);
    await user.type(input, "Phú Quốc");
    await user.click(screen.getByRole("button", { name: "Tìm thử" }));

    expect((await screen.findAllByText("Bãi Sao Phú Quốc")).length).toBeGreaterThanOrEqual(
      1
    );

    // Resolve old slow search with fake marker -> must be ignored
    resolveSlow({
      query: "Truy vấn cũ chậm",
      scope: "places",
      topK: 5,
      columns: {
        fulltext: {
          method: "fulltext",
          latencyMs: 10,
          items: [
            {
              id: "stale-id",
              rank: 1,
              name: "KẾT QUẢ CŨ BỊ TRỄ",
              entityType: "Địa điểm",
              category: "Danh lam",
              location: "N/A",
              score: 0.99,
              description: "Stale",
            },
          ],
        },
        vector: { method: "vector", latencyMs: 10, items: [] },
        hybrid: { method: "hybrid", latencyMs: 10, items: [] },
      },
    });

    await waitFor(() => {
      expect(screen.queryByText("KẾT QUẢ CŨ BỊ TRỄ")).not.toBeInTheDocument();
    });
    expect(screen.getAllByText("Bãi Sao Phú Quốc").length).toBeGreaterThanOrEqual(1);
    spy.mockRestore();
  });

  it("isolates single column error while keeping other columns visible and allows retry", async () => {
    const user = userEvent.setup();
    renderAIIndex();
    await screen.findAllByText("Cà phê Hồ Xuân Hương");

    const spy = vi.spyOn(aiIndexService, "searchPlayground").mockResolvedValueOnce({
      query: "Đà Lạt",
      scope: "places",
      topK: 5,
      columns: {
        fulltext: {
          method: "fulltext",
          latencyMs: 38,
          items: [
            {
              id: "doc-plc-cf-hx",
              rank: 1,
              name: "Cà phê Hồ Xuân Hương",
              entityType: "Địa điểm",
              category: "Ẩm thực",
              location: "Đà Lạt",
              score: 0.71,
              description: "Test",
            },
          ],
        },
        vector: {
          method: "vector",
          latencyMs: 112,
          items: [],
          error: "Lỗi truy vấn VECTOR mô phỏng.",
        },
        hybrid: {
          method: "hybrid",
          latencyMs: 146,
          items: [
            {
              id: "doc-plc-cf-hx",
              rank: 1,
              name: "Cà phê Hồ Xuân Hương",
              entityType: "Địa điểm",
              category: "Ẩm thực",
              location: "Đà Lạt",
              score: 0.9,
              description: "Test",
            },
          ],
        },
      },
    });

    await user.click(screen.getByRole("button", { name: "Tìm thử" }));

    expect(await screen.findByText("Lỗi ở phương pháp VECTOR")).toBeInTheDocument();
    expect(screen.getAllByText("Cà phê Hồ Xuân Hương").length).toBeGreaterThanOrEqual(2);

    spy.mockRestore();
    await user.click(screen.getByRole("button", { name: "Thử lại VECTOR" }));

    await waitFor(() => {
      expect(screen.queryByText("Lỗi ở phương pháp VECTOR")).not.toBeInTheDocument();
    });
  });

  it("opens floating progress panel on start, tracks stages, commits on completion, and supports rerun & full reindex", async () => {
    const user = userEvent.setup();
    renderAIIndex();

    await screen.findByText("1.172 địa điểm · 642 khách sạn");
    await screen.findAllByText("Cà phê Hồ Xuân Hương");

    const origStart = aiIndexService.startReindexJob.bind(aiIndexService);
    const startSpy = vi
      .spyOn(aiIndexService, "startReindexJob")
      .mockImplementation((params) =>
        origStart({ ...params, durationMs: 240 })
      );

    await user.click(screen.getByRole("button", { name: /Cập nhật lại chỉ mục/i }));
    const dialog = screen.getByRole("dialog", { name: /Cập nhật lại chỉ mục\?/i });
    expect(within(dialog).getByText("Chỉ 12 thay đổi đang chờ")).toBeInTheDocument();
    expect(within(dialog).getByText("Lập lại toàn bộ 1.814 bản ghi")).toBeInTheDocument();
    expect(within(dialog).getByText("Hồ Hoàn Kiếm")).toBeInTheDocument();
    expect(within(dialog).getByText("Sửa giờ mở cửa")).toBeInTheDocument();
    expect(within(dialog).getByText("và 9 thay đổi khác")).toBeInTheDocument();

    // Expand all 12 changes inside modal
    await user.click(within(dialog).getByRole("button", { name: "Xem tất cả 12 thay đổi" }));
    expect(within(dialog).getByText("Bún chả Hương Liên")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Bắt đầu cập nhật" }));

    // Modal closes and floating progress panel appears
    const panel = await screen.findByRole("region", {
      name: "Bảng tiến trình cập nhật chỉ mục",
    });
    expect(within(panel).getByText("Đang cập nhật chỉ mục")).toBeInTheDocument();
    expect(within(panel).getByText("Đọc thay đổi")).toBeInTheDocument();
    expect(within(panel).getByText("Tạo embeddings")).toBeInTheDocument();
    expect(within(panel).getByText("Ghi chỉ mục")).toBeInTheDocument();
    expect(within(panel).getByText("Kiểm tra mẫu")).toBeInTheDocument();
    expect(within(panel).getByText(/Minh Anh \(mô phỏng\)/i)).toBeInTheDocument();

    // While running: header button shows "Đang cập nhật...", status bar shows "12 · đang xử lý",
    // previous lastUpdated remains, and playground notes old index version
    expect(screen.getByRole("button", { name: /Đang cập nhật/i })).toBeInTheDocument();
    expect(screen.getByText(/12 · đang xử lý/i)).toBeInTheDocument();
    expect(screen.getByText("30/11/2026 03:00 (tự động)")).toBeInTheDocument();
    expect(
      screen.getByText(/Đang cập nhật chỉ mục ở nền — Tìm thử vẫn sử dụng phiên bản chỉ mục hiện tại \(v1\)/i)
    ).toBeInTheDocument();

    // Wait for completion after all 4 stages succeed
    expect(
      await within(panel).findByText("Cập nhật chỉ mục hoàn tất", {}, { timeout: 3000 })
    ).toBeInTheDocument();
    expect(screen.getByText("1.174 địa điểm · 644 khách sạn")).toBeInTheDocument();
    expect(screen.getByText(/\(thủ công\)/i)).toBeInTheDocument();
    expect(screen.getAllByText("Cà phê Hồ Xuân Hương").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Chỉ mục vừa được cập nhật \(phiên bản v2\)/i)).toBeInTheDocument();

    // Clicking "Tìm thử lại" in panel reruns search and clears version-mismatch banner
    await user.click(within(panel).getByRole("button", { name: "Tìm thử lại" }));
    await waitFor(() => {
      expect(
        screen.queryByText(/Chỉ mục vừa được cập nhật \(phiên bản v2\)/i)
      ).not.toBeInTheDocument();
    });

    // When pending = 0, reopening modal disables pending option and runs full reindex
    await user.click(screen.getByRole("button", { name: /Cập nhật lại chỉ mục/i }));
    const reopenedDialog = screen.getByRole("dialog", {
      name: /Cập nhật lại chỉ mục\?/i,
    });
    const pendingRadio = within(reopenedDialog).getByRole("radio", {
      name: /Chỉ 0 thay đổi đang chờ/i,
    });
    const fullRadio = within(reopenedDialog).getByRole("radio", {
      name: /Lập lại toàn bộ 1\.818 bản ghi/i,
    });
    expect(pendingRadio).toBeDisabled();
    expect(fullRadio).toBeChecked();

    await user.click(within(reopenedDialog).getByRole("button", { name: "Bắt đầu cập nhật" }));
    expect(
      await screen.findByText("Cập nhật chỉ mục hoàn tất", {}, { timeout: 3000 })
    ).toBeInTheDocument();
    expect(screen.getByText(/Chỉ mục vừa được cập nhật \(phiên bản v3\)/i)).toBeInTheDocument();

    startSpy.mockRestore();
  });

  it("supports minimize/hide/reopen without duplicate jobs, preserves task across unmount/remount, keeps mid-job pending changes, and excludes hidden items", async () => {
    const user = userEvent.setup();
    const { unmount } = renderAIIndex();

    await screen.findByText("1.172 địa điểm · 642 khách sạn");

    const origStart = aiIndexService.startReindexJob.bind(aiIndexService);
    const startSpy = vi
      .spyOn(aiIndexService, "startReindexJob")
      .mockImplementation((params) =>
        origStart({ ...params, durationMs: 800 })
      );

    await user.click(screen.getByRole("button", { name: /Cập nhật lại chỉ mục/i }));
    await user.click(screen.getByRole("button", { name: "Bắt đầu cập nhật" }));

    // Minimize -> shows compact bar; Hide (X) -> hides panel without cancelling job
    await user.click(screen.getByRole("button", { name: "Thu gọn bảng tiến trình" }));
    expect(
      screen.getByRole("region", { name: "Tiến trình cập nhật chỉ mục thu gọn" })
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ẩn bảng tiến trình" }));
    expect(
      screen.queryByRole("region", { name: /Tiến trình cập nhật chỉ mục/i })
    ).not.toBeInTheDocument();

    // Clicking "Đang cập nhật..." on page reopens expanded panel & does NOT start a duplicate job
    await user.click(screen.getByRole("button", { name: /Đang cập nhật/i }));
    expect(
      screen.getByRole("region", { name: "Bảng tiến trình cập nhật chỉ mục" })
    ).toBeInTheDocument();
    expect(startSpy).toHaveBeenCalledTimes(1);

    // Push a new pending change while job is running
    aiIndexService.pushSimulatedPendingChange({
      id: "chg-mid-job",
      entityType: "Địa điểm",
      entityName: "Tháp Rùa",
      changeType: "Thêm mới",
      changedAt: "30/11/2026 19:00",
    });

    // Simulate navigating away and returning (unmount + remount) -> same job continues
    unmount();
    renderAIIndex();
    expect(
      await screen.findByRole("region", { name: "Bảng tiến trình cập nhật chỉ mục" })
    ).toBeInTheDocument();
    expect(startSpy).toHaveBeenCalledTimes(1);

    expect(
      await screen.findByText("Cập nhật chỉ mục hoàn tất", {}, { timeout: 3000 })
    ).toBeInTheDocument();

    // Mid-job change MUST remain in pending queue (1 remaining, not wiped)
    await user.click(await screen.findByRole("button", { name: "Xem" }));
    const drawer = screen.getByRole("dialog", {
      name: /Danh sách thay đổi chờ cập nhật chỉ mục/i,
    });
    expect(within(drawer).getByText("Thay đổi chờ cập nhật (1)")).toBeInTheDocument();
    expect(within(drawer).getByText("Tháp Rùa")).toBeInTheDocument();
    await user.click(
      within(drawer).getByRole("button", { name: "Đóng danh sách thay đổi chờ" })
    );

    // "Bà Nà Hills" had "Ngừng hiển thị" in snapshot -> excluded from search results after reindex
    const input = screen.getByLabelText("Truy vấn");
    await user.clear(input);
    await user.type(input, "Bà Nà");
    await user.click(screen.getByRole("button", { name: "Tìm thử" }));
    await waitFor(() => {
      expect(screen.queryByText("Bà Nà Hills")).not.toBeInTheDocument();
    });

    startSpy.mockRestore();
  });

  it("requires confirmation to cancel mid-job, leaves mock store untouched, and allows retry", async () => {
    const user = userEvent.setup();
    renderAIIndex();

    await screen.findByText("1.172 địa điểm · 642 khách sạn");

    const origStart = aiIndexService.startReindexJob.bind(aiIndexService);
    const startSpy = vi
      .spyOn(aiIndexService, "startReindexJob")
      .mockImplementation((params) =>
        origStart({ ...params, durationMs: 1200 })
      );

    await user.click(screen.getByRole("button", { name: /Cập nhật lại chỉ mục/i }));
    await user.click(screen.getByRole("button", { name: "Bắt đầu cập nhật" }));

    await user.click(screen.getByRole("button", { name: "Hủy cập nhật" }));
    const confirmCancel = screen.getByRole("dialog", {
      name: /Xác nhận hủy cập nhật chỉ mục\?/i,
    });
    await user.click(within(confirmCancel).getByRole("button", { name: "Xác nhận hủy" }));

    expect(await screen.findByText("Đã hủy cập nhật chỉ mục")).toBeInTheDocument();
    // Counts, pending queue, and previous timestamp remain completely untouched
    expect(screen.getByText("1.172 địa điểm · 642 khách sạn")).toBeInTheDocument();
    expect(screen.getByText("30/11/2026 03:00 (tự động)")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();

    // Retry succeeds
    startSpy.mockImplementation((params) =>
      origStart({ ...params, durationMs: 120 })
    );
    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(
      await screen.findByText("Cập nhật chỉ mục hoàn tất", {}, { timeout: 3000 })
    ).toBeInTheDocument();
    expect(screen.getByText("1.174 địa điểm · 644 khách sạn")).toBeInTheDocument();

    startSpy.mockRestore();
  });

  it.each(["reading", "embedding", "writing", "verifying"] as const)(
    "handles failure at stage '%s' without committing partial data and allows retry",
    async (stage) => {
      const user = userEvent.setup();
      renderAIIndex();

      await screen.findByText("1.172 địa điểm · 642 khách sạn");

      const origStart = aiIndexService.startReindexJob.bind(aiIndexService);
      const startSpy = vi
        .spyOn(aiIndexService, "startReindexJob")
        .mockImplementationOnce((params) =>
          origStart({ ...params, failAtStage: stage, durationMs: 120 })
        )
        .mockImplementationOnce((params) =>
          origStart({ ...params, durationMs: 120 })
        );

      await user.click(screen.getByRole("button", { name: /Cập nhật lại chỉ mục/i }));
      await user.click(screen.getByRole("button", { name: "Bắt đầu cập nhật" }));

      expect(
        await screen.findByText("Cập nhật chỉ mục thất bại", {}, { timeout: 3000 })
      ).toBeInTheDocument();
      // Pending count stays 12 and lastUpdated remains automatic
      expect(screen.getByText("30/11/2026 03:00 (tự động)")).toBeInTheDocument();
      expect(screen.getByText("1.172 địa điểm · 642 khách sạn")).toBeInTheDocument();

      // Retry succeeds
      await user.click(screen.getByRole("button", { name: "Thử lại" }));
      expect(
        await screen.findByText("Cập nhật chỉ mục hoàn tất", {}, { timeout: 3000 })
      ).toBeInTheDocument();
      expect(screen.getByText("1.174 địa điểm · 644 khách sạn")).toBeInTheDocument();

      startSpy.mockRestore();
    }
  );
});
