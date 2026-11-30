import { AuthProvider } from "@/contexts/AuthContext";
import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/component/ui/tooltip";
import { getPlaceCheckInfo } from "@/mocks/places";
import PlacesPage from "@/routes/places/PlacesPage";
import { placesService } from "@/services/placesService";

function renderPlaces(initialEntry = "/admin/places") {
  return render(
    <TooltipProvider>
      <AuthProvider><MemoryRouter initialEntries={[initialEntry]}>
        <PlacesPage />
      </MemoryRouter></AuthProvider>
    </TooltipProvider>
  );
}

describe("getPlaceCheckInfo 90-day boundary logic", () => {
  it("treats null as Chưa kiểm tra and never overdue", () => {
    const info = getPlaceCheckInfo(null, "2026-11-30");
    expect(info.isUnchecked).toBe(true);
    expect(info.formattedDate).toBe("Chưa kiểm tra");
    expect(info.daysSince).toBeNull();
    expect(info.isOverdue90).toBe(false);
  });

  it("treats exactly 90 days as NOT overdue, and 91+ days as overdue", () => {
    const exact90 = getPlaceCheckInfo("2026-09-01", "2026-11-30");
    expect(exact90.daysSince).toBe(90);
    expect(exact90.isOverdue90).toBe(false);

    const day91 = getPlaceCheckInfo("2026-08-31", "2026-11-30");
    expect(day91.daysSince).toBe(91);
    expect(day91.isOverdue90).toBe(true);

    const day150 = getPlaceCheckInfo("2026-07-03", "2026-11-30");
    expect(day150.daysSince).toBe(150);
    expect(day150.isOverdue90).toBe(true);
  });
});

describe("PlacesPage filters, pagination, drawer & mutations", () => {
  beforeEach(() => {
    placesService.resetMockStore();
  });

  it("renders synced tab counts, paginates filtered results, and resets page on filter change", async () => {
    const user = userEvent.setup();
    renderPlaces();

    expect(await screen.findByText("Chợ Bến Thành")).toBeInTheDocument();
    expect(screen.getByText("20 địa điểm")).toBeInTheDocument();
    expect(screen.getByText("Hiển thị 1–8 trên 20")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Trang 2" }));
    expect(screen.getByText("Hiển thị 9–16 trên 20")).toBeInTheDocument();
    expect(screen.getByText("Cố đô Huế — Đại Nội")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /Quá 90 ngày chưa kiểm tra \(6\)/i })
    );
    expect(screen.getByText("Hiển thị 1–6 trên 6")).toBeInTheDocument();
    expect(screen.getByText("Hồ Hoàn Kiếm")).toBeInTheDocument();
    expect(screen.queryByText("Cố đô Huế — Đại Nội")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Xóa lọc" }));
    expect(screen.getByText("Hiển thị 1–8 trên 20")).toBeInTheDocument();
  });

  it("adds a new place in draft status and updates counts dynamically", async () => {
    const user = userEvent.setup();
    renderPlaces();

    await screen.findByText("Chợ Bến Thành");
    await user.click(screen.getByRole("button", { name: /Thêm địa điểm/i }));

    await user.type(screen.getByLabelText(/Tên địa điểm/i), "Tháp Nhạn Tuy Hòa");
    await user.type(screen.getByLabelText(/Tỉnh\/thành/i), "Phú Yên");
    await user.type(screen.getByLabelText(/Vị trí hiển thị/i), "Tuy Hòa, Phú Yên");
    await user.type(
      screen.getByLabelText(/Địa chỉ chi tiết/i),
      "72 Lê Trung Kiên, Phường 1, Tuy Hòa"
    );

    await user.click(screen.getByRole("button", { name: "Lưu bản nháp" }));

    expect(await screen.findByText("Tháp Nhạn Tuy Hòa")).toBeInTheDocument();
    expect(screen.getByText("21 địa điểm")).toBeInTheDocument();

    const draftTab = screen.getByRole("tab", { name: /Nháp/i });
    expect(await within(draftTab).findByText("4")).toBeInTheDocument();
  });

  it("opens unique details per ID, switches 3 tabs, and distinguishes 0đ vs chưa có dữ liệu", async () => {
    const user = userEvent.setup();
    renderPlaces();

    // Open Chợ Bến Thành (ticketPriceVND = 0, 2 images)
    await screen.findByText("Chợ Bến Thành");
    await user.click(screen.getByRole("button", { name: "Chợ Bến Thành" }));

    const drawer1 = screen.getByRole("dialog", {
      name: /Chi tiết địa điểm Chợ Bến Thành/i,
    });
    expect(within(drawer1).getByText("Miễn phí (0 đ)")).toBeInTheDocument();
    expect(within(drawer1).getByRole("tab", { name: "Hình ảnh (2)" })).toBeInTheDocument();

    await user.click(within(drawer1).getByRole("tab", { name: "Hình ảnh (2)" }));
    expect(within(drawer1).getByText("Bên trong Chợ Bến Thành")).toBeInTheDocument();

    await user.click(within(drawer1).getByRole("tab", { name: "Lịch sử thay đổi" }));
    expect(within(drawer1).getByText("Xác nhận giờ mở cửa mới")).toBeInTheDocument();

    await user.click(within(drawer1).getByRole("button", { name: "Đóng chi tiết địa điểm" }));

    // Open Cà phê Giảng (ticketPriceVND = null, coordinates = null, 1 sourced photo)
    await user.click(screen.getByRole("button", { name: "Cà phê Giảng" }));
    const drawer2 = screen.getByRole("dialog", {
      name: /Chi tiết địa điểm Cà phê Giảng/i,
    });
    expect(within(drawer2).getByRole("tab", { name: "Hình ảnh (1)" })).toBeInTheDocument();
    expect(within(drawer2).getAllByText("Chưa có dữ liệu").length).toBeGreaterThanOrEqual(3);
  });

  it("edits place info (including 0 coordinate) without altering lastCheckedAt", async () => {
    const user = userEvent.setup();
    renderPlaces();

    await screen.findByText("Hồ Hoàn Kiếm");
    await user.click(screen.getByRole("button", { name: "Hồ Hoàn Kiếm" }));

    const drawer = screen.getByRole("dialog", {
      name: /Chi tiết địa điểm Hồ Hoàn Kiếm/i,
    });

    await user.click(within(drawer).getByRole("button", { name: /Sửa thông tin/i }));

    const latInput = within(drawer).getByLabelText(/Vĩ độ/i);
    const lngInput = within(drawer).getByLabelText(/Kinh độ/i);
    await user.clear(latInput);
    await user.type(latInput, "0");
    await user.clear(lngInput);
    await user.type(lngInput, "105.8525");

    await user.click(within(drawer).getByRole("button", { name: "Lưu thay đổi" }));

    expect(await within(drawer).findByText("0, 105.8525")).toBeInTheDocument();
    // Overdue badge remains because editing info does not mark as checked
    expect(within(drawer).getAllByText("Quá 150 ngày").length).toBeGreaterThanOrEqual(1);
  });

  it("marks overdue place as checked, clears warning, and updates overdue filter count", async () => {
    const user = userEvent.setup();
    renderPlaces();

    await screen.findByText("Hồ Hoàn Kiếm");
    await user.click(screen.getByRole("button", { name: "Hồ Hoàn Kiếm" }));

    const drawer = screen.getByRole("dialog", {
      name: /Chi tiết địa điểm Hồ Hoàn Kiếm/i,
    });
    await user.click(within(drawer).getByRole("button", { name: "Đánh dấu đã kiểm tra" }));
    await user.click(screen.getByRole("button", { name: "Xác nhận đã kiểm tra" }));

    expect(await within(drawer).findByText("30/11/2026")).toBeInTheDocument();
    expect(within(drawer).queryByText("Quá 150 ngày")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Quá 90 ngày chưa kiểm tra \(5\)/i })
    ).toBeInTheDocument();
  });

  it("hides published place with required reason without deleting and keeps drawer open", async () => {
    const user = userEvent.setup();
    renderPlaces();

    await screen.findByText("Chợ Bến Thành");
    await user.click(screen.getByRole("button", { name: "Chợ Bến Thành" }));

    const drawer = screen.getByRole("dialog", {
      name: /Chi tiết địa điểm Chợ Bến Thành/i,
    });
    await user.click(within(drawer).getByRole("button", { name: "Ngừng hiển thị" }));

    await user.type(
      screen.getByLabelText(/Lý do ngừng hiển thị/i),
      "Tạm đóng bảo trì mặt bằng"
    );
    await user.click(screen.getByRole("button", { name: "Xác nhận ngừng hiển thị" }));

    // Drawer remains open with updated status
    expect(
      await within(drawer).findByRole("button", { name: "Hiển thị lại" })
    ).toBeInTheDocument();

    const hiddenTab = screen.getByRole("tab", { name: /Ngừng hiển thị/i });
    expect(await within(hiddenTab).findByText("3")).toBeInTheDocument();
  });

  it("renders initial load error state with disabled pagination, preserves filters, and recovers on retry", async () => {
    const user = userEvent.setup();
    const spy = vi
      .spyOn(placesService, "getPlaces")
      .mockRejectedValueOnce(new Error("Lỗi tải danh sách mô phỏng"));

    renderPlaces();

    expect(
      await screen.findByText("Không tải được danh sách địa điểm")
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Lỗi tải dữ liệu đang được mô phỏng để kiểm tra giao diện/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Mã yêu cầu minh họa: req_demo_places_01/i)
    ).toBeInTheDocument();
    expect(screen.getByText("— / — địa điểm")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Trước" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Sau" })).toBeDisabled();
    expect(screen.queryByText("Chưa có địa điểm nào")).not.toBeInTheDocument();

    // Type a search filter before retrying -> preserved after retry succeeds
    await user.type(
      screen.getByLabelText("Tìm địa điểm theo tên hoặc địa chỉ"),
      "Hội An"
    );

    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("Phố cổ Hội An")).toBeInTheDocument();
    expect(screen.queryByText("Chợ Bến Thành")).not.toBeInTheDocument();
    spy.mockRestore();
  });

  it("keeps previous data with warning banner when refresh fails, handles consecutive errors, and recovers on retry", async () => {
    const user = userEvent.setup();
    renderPlaces();

    expect(await screen.findByText("Chợ Bến Thành")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Trang 2" }));
    expect(screen.getByText("Hiển thị 9–16 trên 20")).toBeInTheDocument();

    const spy = vi
      .spyOn(placesService, "getPlaces")
      .mockRejectedValueOnce(new Error("Lỗi làm mới lần 1"))
      .mockRejectedValueOnce(new Error("Lỗi làm mới lần 2"));

    await user.click(screen.getByRole("button", { name: "Làm mới" }));
    expect(
      await screen.findByText(
        "Chưa cập nhật được — đang hiển thị dữ liệu lần tải trước"
      )
    ).toBeInTheDocument();
    // Table & page 2 remain visible
    expect(screen.getByText("Hiển thị 9–16 trên 20")).toBeInTheDocument();

    // Consecutive retry fails -> keeps data and allows another retry
    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(
      await screen.findByText(/Lỗi làm mới lần 2/i)
    ).toBeInTheDocument();

    // Third attempt succeeds -> banner clears and page 2 preserved
    spy.mockRestore();
    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(
      screen.queryByText(
        "Chưa cập nhật được — đang hiển thị dữ liệu lần tải trước"
      )
    ).not.toBeInTheDocument();
    expect(screen.getByText("Hiển thị 9–16 trên 20")).toBeInTheDocument();
  });

  it("imports CSV through 3-step wizard, handles back navigation, duplicate toggle, and double-click protection", async () => {
    const user = userEvent.setup();
    renderPlaces();

    await screen.findByText("Chợ Bến Thành");
    await user.click(screen.getByRole("button", { name: /Nhập dữ liệu/i }));

    const dialog = screen.getByRole("dialog", { name: /Nhập dữ liệu địa điểm/i });
    const csvContent = `name,category,province,location,address,lat,lng,ticket_price
"Bảo tàng Chứng tích Chiến tranh",Di sản,"TP. Hồ Chí Minh","Quận 3, TP. Hồ Chí Minh","28 Võ Văn Tần, Quận 3",10.7795,106.6921,40000
"Chợ Bến Thành",Chợ & mua sắm,"TP. Hồ Chí Minh","Quận 1, TP. Hồ Chí Minh","Đường Lê Lợi, Phường Bến Thành, Quận 1, TP. Hồ Chí Minh",10.7725,106.6980,0
"Dòng Lỗi",Loại Sai,"Hà Nội","Ba Đình","Số 1",99,105,0`;

    const file = new File([csvContent], "test-places.csv", { type: "text/csv" });
    Object.defineProperty(file, "text", {
      value: async () => csvContent,
    });

    const fileInput = within(dialog).getByLabelText(/Chọn file CSV địa điểm/i);
    await user.upload(fileInput, file);

    expect(await within(dialog).findByText("test-places.csv")).toBeInTheDocument();

    // Step 1 -> Step 2
    await user.click(within(dialog).getByRole("button", { name: "Tiếp tục" }));
    expect(within(dialog).getByText("Bảo tàng Chứng tích Chiến tranh")).toBeInTheDocument();
    expect(within(dialog).getByRole("tab", { name: /Tất cả\s*3/i })).toBeInTheDocument();
    expect(within(dialog).getByRole("tab", { name: /Lỗi\s*1/i })).toBeInTheDocument();
    expect(within(dialog).getByRole("tab", { name: /Trùng\s*1/i })).toBeInTheDocument();

    // Filter to Lỗi tab and verify original row number (4) is preserved
    await user.click(within(dialog).getByRole("tab", { name: /Lỗi\s*1/i }));
    expect(within(dialog).getByText("4")).toBeInTheDocument();
    expect(within(dialog).getByText("Dòng Lỗi")).toBeInTheDocument();

    // Unchecking skip disables Continue and stays unchecked
    const skipCheckbox = within(dialog).getByRole("checkbox", {
      name: /Bỏ qua dòng lỗi và dòng trùng/i,
    });
    await user.click(skipCheckbox);
    expect(skipCheckbox).not.toBeChecked();
    expect(within(dialog).getByRole("button", { name: "Tiếp tục" })).toBeDisabled();

    // Re-check skip enables "Tiếp tục với 1 dòng hợp lệ"
    await user.click(skipCheckbox);
    expect(
      within(dialog).getByRole("button", { name: "Tiếp tục với 1 dòng hợp lệ" })
    ).toBeEnabled();

    // Test Back -> Step 1 -> Step 2 preserves selection
    await user.click(within(dialog).getByRole("button", { name: "Quay lại" }));
    expect(within(dialog).getByText("test-places.csv")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Tiếp tục" }));

    // Step 2 -> Step 3
    await user.click(
      within(dialog).getByRole("button", { name: "Tiếp tục với 1 dòng hợp lệ" })
    );

    expect(within(dialog).getByText("1 địa điểm")).toBeInTheDocument();
    expect(within(dialog).getByText("1 dòng lỗi")).toBeInTheDocument();
    expect(within(dialog).getByText("1 dòng trùng")).toBeInTheDocument();

    const importBtn = within(dialog).getByRole("button", {
      name: "Nhập 1 địa điểm vào Nháp",
    });
    // Rapid double click should only import once
    await user.dblClick(importBtn);

    expect(
      await within(dialog).findByText(/Đã nhập thành công 1 địa điểm vào Nháp/i)
    ).toBeInTheDocument();

    // Click "Xem địa điểm vừa nhập" -> filters strictly to that batch
    await user.click(
      within(dialog).getByRole("button", { name: "Xem địa điểm vừa nhập" })
    );

    expect(await screen.findByText("Bảo tàng Chứng tích Chiến tranh")).toBeInTheDocument();
    expect(screen.getByText(/Đợt nhập: batch-/i)).toBeInTheDocument();
    // Pre-existing draft item Cà phê Giảng is excluded by batchFilter
    expect(screen.queryByText("Cà phê Giảng")).not.toBeInTheDocument();

    // Imported item must NOT appear in Đang hiển thị tab
    await user.click(screen.getByRole("button", { name: "Xóa lọc" }));
    await user.click(screen.getByRole("tab", { name: /Đang hiển thị/i }));
    expect(screen.queryByText("Bảo tàng Chứng tích Chiến tranh")).not.toBeInTheDocument();

    const draftTab = screen.getByRole("tab", { name: /Nháp/i });
    expect(await within(draftTab).findByText("4")).toBeInTheDocument();
  });

  it("keeps Step 3 state on import error and succeeds on retry without duplicating", async () => {
    const user = userEvent.setup();
    const spy = vi
      .spyOn(placesService, "importPlacesBatch")
      .mockRejectedValueOnce(new Error("Lỗi ghi kho mock tạm thời"));

    renderPlaces();
    await screen.findByText("Chợ Bến Thành");

    await user.click(screen.getByRole("button", { name: /Nhập dữ liệu/i }));
    const dialog = screen.getByRole("dialog", { name: /Nhập dữ liệu địa điểm/i });

    const csv = `name,category,province,location,address
"Bảo tàng Lịch sử",Di sản,"TP. Hồ Chí Minh","Quận 1","2 Nguyễn Bỉnh Khiêm, Quận 1"`;
    const file = new File([csv], "retry.csv", { type: "text/csv" });
    Object.defineProperty(file, "text", { value: async () => csv });

    await user.upload(within(dialog).getByLabelText(/Chọn file CSV địa điểm/i), file);
    await user.click(within(dialog).getByRole("button", { name: "Tiếp tục" }));
    await user.click(
      within(dialog).getByRole("button", { name: "Tiếp tục với 1 dòng hợp lệ" })
    );

    await user.click(
      within(dialog).getByRole("button", { name: "Nhập 1 địa điểm vào Nháp" })
    );

    expect(
      await within(dialog).findByText("Lỗi ghi kho mock tạm thời")
    ).toBeInTheDocument();

    // Retry succeeds cleanly
    await user.click(
      within(dialog).getByRole("button", { name: "Nhập 1 địa điểm vào Nháp" })
    );
    expect(
      await within(dialog).findByText(/Đã nhập thành công 1 địa điểm vào Nháp/i)
    ).toBeInTheDocument();

    spy.mockRestore();
  });

  it("handles 0 search results without showing empty-store card and restores list on clear all filters", async () => {
    const user = userEvent.setup();
    renderPlaces();

    expect(await screen.findByText("Chợ Bến Thành")).toBeInTheDocument();

    const searchInput = screen.getByLabelText("Tìm địa điểm theo tên hoặc địa chỉ");
    await user.type(searchInput, "cáp treo không tồn tại xyz");

    expect(
      screen.getByText("Không tìm thấy địa điểm phù hợp")
    ).toBeInTheDocument();
    expect(screen.getByText("0 kết quả")).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Phân trang địa điểm" })
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Chưa có địa điểm nào")).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Xóa tất cả bộ lọc" })
    );
    expect(screen.getByText("Hiển thị 1–8 trên 20")).toBeInTheDocument();
  });

  it("renders empty store state with Add & Import actions and switches to list after adding", async () => {
    const user = userEvent.setup();
    const getSpy = vi
      .spyOn(placesService, "getPlaces")
      .mockResolvedValueOnce([]);

    renderPlaces();

    expect(await screen.findByText("Chưa có địa điểm nào")).toBeInTheDocument();
    const addButtons = screen.getAllByRole("button", { name: /Thêm địa điểm/i });
    const importButtons = screen.getAllByRole("button", { name: /Nhập dữ liệu/i });
    expect(addButtons.length).toBeGreaterThanOrEqual(2);
    expect(importButtons.length).toBeGreaterThanOrEqual(2);

    // Click empty-state "Thêm địa điểm" and create a place -> switches to list automatically
    await user.click(addButtons[addButtons.length - 1]);
    await user.type(screen.getByLabelText(/Tên địa điểm/i), "Đồi Chè Cầu Đất");
    await user.type(screen.getByLabelText(/Tỉnh\/thành/i), "Lâm Đồng");
    await user.type(screen.getByLabelText(/Vị trí hiển thị/i), "Đà Lạt, Lâm Đồng");
    await user.type(
      screen.getByLabelText(/Địa chỉ chi tiết/i),
      "Xuân Trường, Đà Lạt, Lâm Đồng"
    );
    await user.click(screen.getByRole("button", { name: "Lưu bản nháp" }));

    expect(await screen.findByText("Đồi Chè Cầu Đất")).toBeInTheDocument();
    expect(screen.queryByText("Chưa có địa điểm nào")).not.toBeInTheDocument();

    getSpy.mockRestore();
  });
});

it("dismisses a place photo without closing the place drawer", async () => {
 const user=userEvent.setup();renderPlaces();
 await user.click(await screen.findByRole("button",{name:"Chợ Bến Thành"}));
 const drawer=screen.getByRole("dialog",{name:"Chi tiết địa điểm Chợ Bến Thành"});
 const opener=within(drawer).getByRole("button",{name:"Xem ảnh lớn Chợ Bến Thành"});
 await user.click(opener);expect(screen.getByRole("dialog",{name:"Chợ Bến Thành"})).toBeInTheDocument();
 await user.keyboard("{Escape}");
 await waitFor(()=>expect(screen.queryByRole("dialog",{name:"Chợ Bến Thành"})).not.toBeInTheDocument());
 expect(drawer).toBeInTheDocument();await waitFor(()=>expect(opener).toHaveFocus());
});
