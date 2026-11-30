import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/component/ui/tooltip";
import { isReportOverdue48h } from "@/mocks/placeReports";
import PlaceReportsPage from "@/routes/places/reports/PlaceReportsPage";
import { dashboardService } from "@/services/dashboardService";
import { placeReportsService } from "@/services/placeReportsService";
import { placesService } from "@/services/placesService";

function renderReportsPage(initialUrl = "/admin/places/reports") {
  return render(
    <TooltipProvider>
      <MemoryRouter initialEntries={[initialUrl]}>
        <PlaceReportsPage />
      </MemoryRouter>
    </TooltipProvider>
  );
}

describe("PlaceReportsPage filters, 48h overdue, editing, workflow & sync", () => {
  beforeEach(() => {
    placeReportsService.resetMockStore();
    placesService.resetMockStore();
  });

  it("checks 48h overdue rule strictly on unfinished reports", () => {
    expect(
      isReportOverdue48h({
        status: "pending",
        submittedAtIso: "2026-11-28T21:39:00+07:00", // exactly 48h -> NOT overdue
      })
    ).toBe(false);
    expect(
      isReportOverdue48h({
        status: "pending",
        submittedAtIso: "2026-11-28T21:38:00+07:00", // > 48h -> overdue
      })
    ).toBe(true);
    expect(
      isReportOverdue48h({
        status: "resolved",
        submittedAtIso: "2026-11-20T08:00:00+07:00", // finished -> never overdue
      })
    ).toBe(false);
  });

  it("renders 7 pending reports, pagination, 48h badges, and filters strictly by status/search/time", async () => {
    const user = userEvent.setup();
    renderReportsPage();

    expect(await screen.findByText("7 báo cáo chờ xử lý")).toBeInTheDocument();
    expect(screen.getByText("1–5 / 7")).toBeInTheDocument();
    // 2 overdue pending reports visible on page 1
    expect(screen.getAllByText("Quá 48 giờ").length).toBe(2);

    // Search by code
    const searchInput = screen.getByLabelText("Tìm báo cáo");
    await user.type(searchInput, "#R-2057");
    expect(screen.getByText("1–1 / 1")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Báo cáo #R-2057/i })).toBeInTheDocument();

    // Not found state & clear filter
    await user.clear(searchInput);
    await user.type(searchInput, "khong-ton-tai-xyz");
    expect(
      screen.getByText("Không tìm thấy báo cáo phù hợp")
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Xóa lọc" })[0]);

    // After clearing filters (status = all, timeRange = all), all 10 reports show
    expect(screen.getByText("1–5 / 10")).toBeInTheDocument();
  });

  it("does not infer suggested values for free-text-only reports and never auto-hides closed places", async () => {
    const user = userEvent.setup();
    renderReportsPage();

    await screen.findByText("7 báo cáo chờ xử lý");

    // Select #R-2054 (Chợ đêm Đà Lạt - free-text only, no suggested object)
    await user.click(screen.getByRole("button", { name: /Chợ đêm Đà Lạt/i }));
    expect(
      screen.getByText(/Báo cáo chỉ có mô tả tự do, không có giá trị đề xuất cấu trúc/i)
    ).toBeInTheDocument();

    // Select #R-2055 (Bún chả Hương Liên - closed report) -> place remains published
    await user.click(screen.getByRole("button", { name: /Bún chả Hương Liên/i }));
    expect(
      screen.getByText(/Không tự động chuyển địa điểm sang Ngừng hiển thị/i)
    ).toBeInTheDocument();
    const place = await placesService.getPlaceById("plc-12");
    expect(place.status).not.toBe("hidden");
  });

  it("edits place from report without auto-resolving, records source code, resolves, and syncs dashboard counts", async () => {
    const user = userEvent.setup();
    renderReportsPage();

    await screen.findByText("7 báo cáo chờ xử lý");

    // #R-2058 (Chợ Bến Thành) is selected by default
    expect(screen.getByText("06:00 – 22:00")).toBeInTheDocument();
    expect(screen.getByText("06:00 – 18:00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sửa địa điểm" }));
    const editDialog = screen.getByRole("dialog", {
      name: /Sửa địa điểm từ báo cáo #R-2058/i,
    });
    await user.click(
      within(editDialog).getByRole("button", { name: "Chép đề xuất vào form" })
    );
    await user.click(
      within(editDialog).getByRole("button", { name: "Lưu sửa địa điểm" })
    );

    // Place store updated & revision includes #R-2058; report is NOT auto-resolved
    await waitFor(async () => {
      const updatedPlace = await placesService.getPlaceById("plc-01");
      expect(updatedPlace.openingHours).toBe("06:00 – 18:00");
      expect(updatedPlace.revisions[0].action).toContain("#R-2058");
    });
    expect(
      await screen.findByText(/Đã lưu chỉnh sửa địa điểm từ báo cáo này/i)
    ).toBeInTheDocument();

    // Explicitly mark as resolved
    await user.click(screen.getByRole("button", { name: "Đánh dấu đã xử lý" }));
    const resolveDialog = screen.getByRole("dialog", {
      name: /Xác nhận đánh dấu đã xử lý\?/i,
    });
    await user.click(
      within(resolveDialog).getByRole("button", { name: "Xác nhận hoàn tất" })
    );

    // Pending count synced to 6 across service, page & dashboard
    expect(await screen.findByText("6 báo cáo chờ xử lý")).toBeInTheDocument();
    expect(placeReportsService.getReportCounts().pending).toBe(6);
    const dashSnap = await dashboardService.getSnapshot("7d");
    expect(dashSnap.kpis.pendingReports).toBe(6);
  });

  it("validates dismiss modal (no pre-selected reason, 500-char limit, dirty cancel guard, mock notification without leaking note) and recovers from load error", async () => {
    const user = userEvent.setup();
    const spy = vi
      .spyOn(placeReportsService, "getReports")
      .mockRejectedValueOnce(new Error("Lỗi mạng mô phỏng"));

    renderReportsPage();
    expect(
      await screen.findByText("Không thể tải danh sách báo cáo")
    ).toBeInTheDocument();

    spy.mockRestore();
    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("7 báo cáo chờ xử lý")).toBeInTheDocument();

    // Type unsaved note then switch report -> triggers unsaved guard
    const noteInput = screen.getByLabelText("Ghi chú xử lý nội bộ");
    await user.type(noteInput, "Ghi chú nháp chưa lưu");
    await user.click(screen.getByRole("button", { name: /Hồ Hoàn Kiếm/i }));
    const guardDialog = screen.getByRole("dialog", {
      name: /Bạn có ghi chú xử lý chưa lưu/i,
    });
    await user.click(
      within(guardDialog).getByRole("button", { name: "Ở lại" })
    );
    expect(noteInput).toHaveValue("Ghi chú nháp chưa lưu");

    // Open Dismiss Modal for #R-2058
    await user.click(screen.getByRole("button", { name: "Bỏ qua báo cáo" }));
    const dismissDialog = screen.getByRole("dialog", {
      name: /Bỏ qua báo cáo #R-2058\?/i,
    });

    // No reason is pre-selected and note starts blank (0/500)
    const radios = within(dismissDialog).getAllByRole("radio");
    expect(radios).toHaveLength(4);
    for (const r of radios) {
      expect(r).not.toBeChecked();
    }
    const modalNote = within(dismissDialog).getByLabelText(/Ghi chú xử lý/i);
    expect(modalNote).toHaveValue("");
    expect(within(dismissDialog).getByText("0/500")).toBeInTheDocument();

    // Submit empty -> both reason & note errors shown
    await user.click(
      within(dismissDialog).getByRole("button", { name: "Xác nhận bỏ qua" })
    );
    expect(
      within(dismissDialog).getByText("Vui lòng chọn lý do bỏ qua báo cáo.")
    ).toBeInTheDocument();
    expect(
      within(dismissDialog).getByText("Vui lòng nhập ghi chú xử lý.")
    ).toBeInTheDocument();

    // Exceed 500 chars -> blocked
    await user.click(
      within(dismissDialog).getByRole("radio", {
        name: "Thông tin hiện tại đã đúng",
      })
    );
    await user.click(modalNote);
    await user.paste("a".repeat(501));
    expect(within(dismissDialog).getByText("501/500")).toBeInTheDocument();
    await user.click(
      within(dismissDialog).getByRole("button", { name: "Xác nhận bỏ qua" })
    );
    expect(
      within(dismissDialog).getByText(/không được vượt quá 500 ký tự/i)
    ).toBeInTheDocument();

    // Valid note + check notification checkbox -> creates polite mock notification without leaking internal note
    await user.clear(modalNote);
    await user.type(
      modalNote,
      "Đã gọi BQL chợ ngày 30/11: chợ vẫn mở đến 22:00."
    );
    await user.click(
      within(dismissDialog).getByRole("checkbox", {
        name: /Gửi thông báo cảm ơn cho người báo cáo/i,
      })
    );
    await user.click(
      within(dismissDialog).getByRole("button", { name: "Xác nhận bỏ qua" })
    );

    expect(await screen.findByText("6 báo cáo chờ xử lý")).toBeInTheDocument();
    expect(
      screen.getByText(/Báo cáo #R-2058 đã chuyển sang "Bỏ qua"/i)
    ).toBeInTheDocument();

    // Place info & lastCheckedAt remain unchanged
    const place = await placesService.getPlaceById("plc-01");
    expect(place.openingHours).toBe("06:00 – 22:00");
    expect(place.lastCheckedAt).toBe("2026-11-12");

    // Mock notification created without leaking internal note
    const notifications = placeReportsService.getReporterNotifications();
    expect(notifications).toHaveLength(1);
    expect(notifications[0].reportCode).toBe("#R-2058");
    expect(notifications[0].message).not.toContain("Đã gọi BQL");
  });

  it("handles duplicate reason selection, failure/retry preserving form data, and dirty cancel reset across reports", async () => {
    const user = userEvent.setup();
    renderReportsPage();

    await screen.findByText("7 báo cáo chờ xử lý");

    // Open Dismiss Modal for #R-2058, type dirty note, then click Cancel -> asks confirmation
    await user.click(screen.getByRole("button", { name: "Bỏ qua báo cáo" }));
    let dismissDialog = screen.getByRole("dialog", {
      name: /Bỏ qua báo cáo #R-2058\?/i,
    });
    await user.click(
      within(dismissDialog).getByRole("radio", { name: "Trùng báo cáo khác" })
    );
    await user.type(
      within(dismissDialog).getByLabelText(/Ghi chú xử lý/i),
      "Ghi chú tạm"
    );
    await user.click(within(dismissDialog).getByRole("button", { name: "Hủy" }));
    const discardDialog = screen.getByRole("dialog", {
      name: /Bỏ thay đổi đang nhập\?/i,
    });
    await user.click(
      within(discardDialog).getByRole("button", { name: "Bỏ thay đổi" })
    );
    expect(
      screen.queryByRole("dialog", { name: /Bỏ qua báo cáo #R-2058\?/i })
    ).not.toBeInTheDocument();

    // Switch to #R-2057 -> modal opens fresh without carrying over #R-2058 data
    await user.click(screen.getByRole("button", { name: /Hồ Hoàn Kiếm/i }));
    await user.click(screen.getByRole("button", { name: "Bỏ qua báo cáo" }));
    dismissDialog = screen.getByRole("dialog", {
      name: /Bỏ qua báo cáo #R-2057\?/i,
    });
    expect(within(dismissDialog).getByLabelText(/Ghi chú xử lý/i)).toHaveValue("");

    // Select "Không đủ bằng chứng", simulate failure -> form data preserved -> retry succeeds without notification
    await user.click(
      within(dismissDialog).getByRole("radio", { name: "Không đủ bằng chứng" })
    );
    await user.type(
      within(dismissDialog).getByLabelText(/Ghi chú xử lý/i),
      "Ảnh mờ không xác định được vị trí."
    );

    const dismissSpy = vi
      .spyOn(placeReportsService, "dismissReport")
      .mockRejectedValueOnce(new Error("Lỗi kết nối mô phỏng"));

    await user.click(
      within(dismissDialog).getByRole("button", { name: "Xác nhận bỏ qua" })
    );
    expect(
      await within(dismissDialog).findByText("Lỗi kết nối mô phỏng")
    ).toBeInTheDocument();
    expect(within(dismissDialog).getByLabelText(/Ghi chú xử lý/i)).toHaveValue(
      "Ảnh mờ không xác định được vị trí."
    );

    dismissSpy.mockRestore();
    await user.click(
      within(dismissDialog).getByRole("button", { name: "Xác nhận bỏ qua" })
    );
    expect(await screen.findByText("6 báo cáo chờ xử lý")).toBeInTheDocument();
    // Unchecked checkbox -> no mock notification created
    expect(placeReportsService.getReporterNotifications()).toHaveLength(0);
  });
});
