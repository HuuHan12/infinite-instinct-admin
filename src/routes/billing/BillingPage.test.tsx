import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import { AuthProvider, DEMO_PROFILES } from "@/contexts/AuthContext";
import BillingPage from "./BillingPage";
import { billingService } from "@/services/billingService";
import { usersService } from "@/services/usersService";
class ResizeObserverStub { observe() {} unobserve() {} disconnect() {} }
globalThis.ResizeObserver = ResizeObserverStub;
function mount(entry = "/admin/billing") { render(<AuthProvider><MemoryRouter initialEntries={[entry]}><BillingPage /></MemoryRouter></AuthProvider>); }
beforeEach(() => { localStorage.clear(); billingService.resetMockStore(); usersService.resetMockStore(); });
it("renders orders, resets pagination when filtering, and saves notes without changing payment state", async () => {
  const user = userEvent.setup(); mount();
  const table = await screen.findByRole("table");
  expect(within(table).getAllByRole("row")).toHaveLength(8);
  await user.click(screen.getByRole("button", { name: "Sau" }));
  expect(screen.getByText("Trang 2/4")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /Cần đối soát/ }));
  expect(screen.getByText("Trang 1/1")).toBeInTheDocument();
  expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(3);
  await user.click(screen.getByRole("button", { name: "Chi tiết II-24115" }));
  const drawer = screen.getByRole("dialog", { name: "Chi tiết đơn thanh toán" });
  expect(within(drawer).getByText(/chưa được ghi nhận vào doanh thu/)).toBeInTheDocument();
  await user.type(within(drawer).getByLabelText("Ghi chú rà soát (5–500 ký tự)"), "Đã xem sai lệch, chờ kiểm tra nguồn mẫu");
  await user.click(within(drawer).getByRole("button", { name: "Lưu ghi chú đối soát" }));
  expect(await within(drawer).findByText("Đã xem sai lệch, chờ kiểm tra nguồn mẫu")).toBeInTheDocument();
  expect(within(drawer).getAllByText("Cần đối soát")).toHaveLength(2);
  await within(drawer).findByRole("button", { name: "Lưu ghi chú đối soát" });
  await user.tab();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});
it("shows free/premium/pro subscriptions and confirmed revenue from the same store", async () => {
  const user = userEvent.setup(); mount(); await screen.findByRole("table");
  await user.click(screen.getByRole("tab", { name: "Gói đang dùng" }));
  expect(screen.getByText(/Không gộp tài khoản/)).toBeInTheDocument();
  expect(screen.getByRole("columnheader", { name: "Gói hiện tại" })).toBeInTheDocument();
  await user.click(screen.getByRole("tab", { name: "Doanh thu" }));
  expect(screen.getByRole("heading", { name: "Doanh thu đã xác nhận" })).toBeInTheDocument();
  expect(screen.getByText(/phí nâng cấp tính một lần/)).toBeInTheDocument();
});
it("honors a user ID deep link without treating a username as email", async () => {
  mount("/admin/billing?userId=usr-lananh");
  const table = await screen.findByRole("table");
  expect(within(table).getAllByText("lananh_travel").length).toBeGreaterThan(0);
  expect(within(table).queryByText("ductrung92")).not.toBeInTheDocument();
});
it("retains cached rows on errors and recovers with filters intact", async () => {
  const user = userEvent.setup(); mount(); await screen.findByRole("table");
  await user.selectOptions(screen.getByLabelText("Gói"), "PRO");
  await user.selectOptions(screen.getByLabelText("Trạng thái demo"), "error");
  expect(await screen.findByRole("alert")).toHaveTextContent("Giữ dữ liệu cũ");
  expect(screen.getByRole("button", { name: "Xuất CSV" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Thử lại" }));
  await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  expect(screen.getByLabelText("Gói")).toHaveValue("PRO");
  await user.type(screen.getByLabelText("Tìm đơn, username hoặc email"), "no-such-order");
  expect(screen.getByText("Không tìm thấy đơn thanh toán")).toBeInTheDocument();
});
it("blocks a moderator before loading billing data", async () => {
  localStorage.setItem("infinite-instinct-admin-session", JSON.stringify(DEMO_PROFILES.MODERATOR));
  const read = vi.spyOn(billingService, "list");
  mount();
  expect(screen.getByRole("heading", { name: /không có quyền truy cập/ })).toBeInTheDocument();
  expect(read).not.toHaveBeenCalled(); read.mockRestore();
});

it("creates a supplement request once and rechecks without confirming the order", async () => {
 const user=userEvent.setup(); mount(); await screen.findByRole("table");
 await user.click(screen.getByRole("button",{name:"Chi tiết II-24115"}));
 const drawer=screen.getByRole("dialog",{name:"Chi tiết đơn thanh toán"});
 await user.click(within(drawer).getByRole("button",{name:"Tạo yêu cầu thanh toán bổ sung"}));
 expect(within(drawer).getByText(/Số tiền:.*49/)).toBeInTheDocument();
 await user.type(within(drawer).getByLabelText("Lý do yêu cầu (5–500 ký tự)"),"Thiếu tiền theo fixture minh họa");
 await user.click(within(drawer).getByRole("button",{name:"Xác nhận tạo yêu cầu mẫu"}));
 expect(await within(drawer).findByRole("status")).toHaveTextContent("Đã tạo yêu cầu mô phỏng");
 expect(within(drawer).getByRole("button",{name:"Tạo yêu cầu thanh toán bổ sung"})).toBeDisabled();
 await user.click(within(drawer).getByRole("button",{name:"Kiểm tra lại trạng thái với payOS"}));
 await waitFor(()=>expect(within(drawer).getByRole("status")).toHaveTextContent("trạng thái thanh toán giữ nguyên"));
 expect(within(drawer).getAllByText("Cần đối soát")).toHaveLength(2);
});
