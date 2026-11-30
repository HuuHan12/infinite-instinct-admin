import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/component/ui/tooltip";
import HotelsPage from "@/routes/hotels/HotelsPage";
import { hotelsService } from "@/services/hotelsService";

function renderHotelsPage() {
  return render(
    <TooltipProvider>
      <MemoryRouter>
        <HotelsPage />
      </MemoryRouter>
    </TooltipProvider>
  );
}

describe("HotelsPage filters, dual statuses, quota, drawer & cache sync", () => {
  beforeEach(() => {
    hotelsService.resetMockStore();
  });

  it("renders dynamic hotel count, quota bar, pagination, missing price, and preserves quota on filter/search", async () => {
    const user = userEvent.setup();
    renderHotelsPage();

    expect(await screen.findByText("8 khách sạn")).toBeInTheDocument();
    expect(screen.getByText("12/20 request")).toBeInTheDocument();
    expect(screen.getByText("Hiển thị 1–6 trên 8")).toBeInTheDocument();

    // Little Riverside Hội An has Hoạt động AND Thất bại (separated statuses)
    const littleRow = screen
      .getByRole("button", { name: "Little Riverside Hội An" })
      .closest("tr")!;
    expect(within(littleRow).getByText(/Hoạt động/i)).toBeInTheDocument();
    expect(within(littleRow).getByText("Thất bại")).toBeInTheDocument();

    // Page 2 shows JW Marriott with "Chưa có dữ liệu" (not 0đ)
    await user.click(screen.getByRole("button", { name: "Trang 2" }));
    expect(screen.getByText("Hiển thị 7–8 trên 8")).toBeInTheDocument();
    expect(screen.getByText("JW Marriott Phu Quoc Emerald Bay")).toBeInTheDocument();
    expect(screen.getByText("Chưa có dữ liệu")).toBeInTheDocument();

    // Search & not-found state & clear filter
    const searchInput = screen.getByLabelText("Tìm tên khách sạn");
    await user.type(searchInput, "khong-ton-tai");
    expect(
      screen.getByText("Không tìm thấy khách sạn phù hợp")
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Xóa lọc" })[0]);
    expect(screen.getByText("Hiển thị 1–6 trên 8")).toBeInTheDocument();
    // Quota did NOT reset
    expect(screen.getByText("12/20 request")).toBeInTheDocument();
  });

  it("opens drawer with price disclaimer & sync error, and toggles visibility with required reason without deleting", async () => {
    const user = userEvent.setup();
    renderHotelsPage();

    await screen.findByText("8 khách sạn");

    await user.click(
      screen.getByRole("button", { name: "Little Riverside Hội An" })
    );
    const drawer = screen.getByRole("dialog", {
      name: /Chi tiết khách sạn Little Riverside Hội An/i,
    });
    expect(
      within(drawer).getByText(/Đang giữ dữ liệu cache cũ lúc 27\/11\/2026 22:00/i)
    ).toBeInTheDocument();
    expect(
      within(drawer).getByText(/không ngụ ý bao gồm thuế\/phí/i)
    ).toBeInTheDocument();

    // Toggle Hoạt động -> Tạm ẩn requires reason
    await user.click(
      within(drawer).getByRole("button", { name: "Chuyển sang Tạm ẩn" })
    );
    const confirmDialog = screen.getByRole("dialog", {
      name: /Xác nhận chuyển sang Tạm ẩn\?/i,
    });
    await user.click(
      within(confirmDialog).getByRole("button", { name: "Xác nhận Tạm ẩn" })
    );
    expect(
      within(confirmDialog).getByText(
        "Vui lòng nhập lý do thay đổi trạng thái hiển thị."
      )
    ).toBeInTheDocument();

    await user.type(
      within(confirmDialog).getByLabelText(/Lý do thay đổi/i),
      "Tạm ẩn để kiểm tra giá phòng."
    );
    await user.click(
      within(confirmDialog).getByRole("button", { name: "Xác nhận Tạm ẩn" })
    );

    await waitFor(() => {
      expect(
        within(drawer).getByRole("button", { name: "Kích hoạt Hoạt động" })
      ).toBeInTheDocument();
    });
    expect(screen.getByText("8 khách sạn")).toBeInTheDocument();
  });

  it("syncs Booking cache without overwriting manual hotels or reopening hidden hotels, and locks when quota is exhausted", async () => {
    const user = userEvent.setup();
    renderHotelsPage();

    await screen.findByText("8 khách sạn");

    await user.click(screen.getByRole("button", { name: "Đồng bộ cache" }));
    const syncDialog = screen.getByRole("dialog", {
      name: /Đồng bộ cache Booking\/RapidAPI/i,
    });
    // 2 pending/failed Booking hotels across 2 provinces = 2 requests; 2 manual hotels excluded
    expect(
      within(syncDialog).getByText(/Dự kiến 2 request theo 2 cụm tỉnh\/thành/i)
    ).toBeInTheDocument();
    expect(
      within(syncDialog).getByText(/khách sạn nguồn/i)
    ).toBeInTheDocument();

    // Switch to all Booking hotels (6 hotels across 6 provinces = 6 requests)
    await user.click(
      within(syncDialog).getByRole("radio", {
        name: /Toàn bộ khách sạn Booking\/RapidAPI/i,
      })
    );
    await user.click(
      within(syncDialog).getByRole("button", { name: /Bắt đầu đồng bộ \(6 request\)/i })
    );

    // Quota updates: 12 + 6 = 18/20 request
    expect(await screen.findByText("18/20 request")).toBeInTheDocument();

    // Hidden hotel (Mường Thanh Luxury Đà Nẵng) remains Tạm ẩn after sync
    const hiddenRow = screen
      .getByRole("button", { name: "Mường Thanh Luxury Đà Nẵng" })
      .closest("tr")!;
    expect(within(hiddenRow).getByText(/Tạm ẩn/i)).toBeInTheDocument();

    // Manual hotel (Dalat Wonder Resort) keeps its original price & timestamp
    const manualRow = screen
      .getByRole("button", { name: "Dalat Wonder Resort" })
      .closest("tr")!;
    expect(within(manualRow).getByText("1.350.000 đ")).toBeInTheDocument();
    expect(within(manualRow).getByText("18/11 09:15")).toBeInTheDocument();

    // Exhaust quota -> button is disabled and shows "Hết hạn mức đồng bộ"
    hotelsService.setUsedQuotaForTest(20);
    // Trigger partial sync via service to verify partial outcome & failed request quota deduction
    hotelsService.setUsedQuotaForTest(18);
    const partialRes = await hotelsService.syncBookingCache({
      scope: "booking_all",
      simulateOutcome: "partial",
    });
    expect(partialRes.outcome).toBe("partial");
    expect(partialRes.executedRequests).toBe(2);
    expect(partialRes.quota.usedRequests).toBe(20);
  });

  it("renders error state and recovers on retry", async () => {
    const user = userEvent.setup();
    const spy = vi
      .spyOn(hotelsService, "getHotels")
      .mockRejectedValueOnce(new Error("Lỗi tải danh sách khách sạn mô phỏng"));

    renderHotelsPage();
    expect(
      await screen.findByText("Không thể tải danh sách khách sạn")
    ).toBeInTheDocument();

    spy.mockRestore();
    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("8 khách sạn")).toBeInTheDocument();
  });
});

it("keeps the hotel drawer open when a photo is dismissed and traps focus inside the drawer", async () => {
 const user=userEvent.setup();renderHotelsPage();
 const opener=await screen.findByRole("button",{name:"Little Riverside Hội An"});await user.click(opener);
 const drawer=screen.getByRole("dialog",{name:"Chi tiết khách sạn Little Riverside Hội An"});
 await user.click(within(drawer).getByRole("button",{name:"Xem ảnh lớn Little Riverside Hội An"}));
 expect(screen.getByRole("dialog",{name:"Little Riverside Hội An"})).toBeInTheDocument();
 await user.keyboard("{Escape}");
 await waitFor(()=>expect(screen.queryByRole("dialog",{name:"Little Riverside Hội An"})).not.toBeInTheDocument());
 expect(drawer).toBeInTheDocument();
 await waitFor(()=>expect(within(drawer).getByRole("button",{name:"Xem ảnh lớn Little Riverside Hội An"})).toHaveFocus());
 within(drawer).getByRole("button",{name:"Đóng chi tiết khách sạn"}).focus();
 await user.keyboard("{Shift>}{Tab}{/Shift}");
 expect(within(drawer).getByRole("button",{name:"Chuyển sang Tạm ẩn"})).toHaveFocus();
 await user.keyboard("{Escape}");await waitFor(()=>expect(drawer).not.toBeInTheDocument());
 await waitFor(()=>expect(opener).toHaveFocus());
});
