import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import AILogsPage from "./TechnicalActivityPage";
import { aiLogsService } from "@/services/aiLogsService";

function mount() { render(<MemoryRouter><AILogsPage /></MemoryRouter>); }
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
it("filters, paginates, opens a log and returns focus after Escape", async () => {
  const user = userEvent.setup();
  mount();
  const table = await screen.findByRole("table");
  expect(within(table).getAllByRole("row")).toHaveLength(7);
  const request = within(table).getAllByRole("button")[0];
  await user.click(request);
  const drawer = screen.getByRole("dialog", { name: "Chi tiết nhật ký" });
  expect(within(drawer).getByText("RATE_LIMIT")).toBeInTheDocument();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(request).toHaveFocus());
  await user.click(screen.getByRole("button", { name: "Sau" }));
  expect(screen.getByRole("button", { name: "Trang 2" })).toHaveAttribute("aria-current", "page");
  await user.type(screen.getByRole("textbox", { name: /Tìm request ID/i }), "does-not-exist");
  expect(screen.getByText("Không tìm thấy nhật ký")).toBeInTheDocument();
  await user.click(screen.getAllByRole("button", { name: "Xóa bộ lọc" })[0]);
  expect(screen.getByRole("button", { name: "Trang 1" })).toHaveAttribute("aria-current", "page");
  await user.click(screen.getByRole("tab", { name: /Nhật ký tạo lịch trình/ }));
  expect(screen.getByRole("columnheader", { name: "Mã chuyến đi" })).toBeInTheDocument();
});
it("keeps stale data on errors, retries with filters and distinguishes a truly empty store", async () => {
  const user = userEvent.setup();
  mount();
  await screen.findByRole("table");
  await user.selectOptions(screen.getByLabelText("Công cụ"), "search_hotels");
  await user.selectOptions(screen.getByLabelText("Trạng thái demo"), "error");
  expect(await screen.findByRole("alert")).toHaveTextContent("Đang giữ dữ liệu cũ");
  expect(screen.getByRole("table")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Xuất CSV" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Thử lại" }));
  await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  expect(screen.getByLabelText("Công cụ")).toHaveValue("search_hotels");
  await user.selectOptions(screen.getByLabelText("Trạng thái demo"), "empty");
  expect(await screen.findByText("Chưa có nhật ký")).toBeInTheDocument();
});
it("exports the complete filtered set, not just the visible page", async () => {
  const user = userEvent.setup();
  vi.stubGlobal("URL", { createObjectURL: vi.fn(() => "blob:demo"), revokeObjectURL: vi.fn() });
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  mount();
  await screen.findByRole("table");
  await user.click(screen.getByRole("button", { name: "Xuất CSV" }));
  expect(click).toHaveBeenCalledOnce();
  const blob = vi.mocked(URL.createObjectURL).mock.calls[0][0] as Blob;
  expect(blob.size).toBeGreaterThan(5000);
  vi.unstubAllGlobals();
});
it("ignores a late response from a superseded load", async () => {
  const rows = await aiLogsService.list();
  let resolveOld!: (value: typeof rows) => void;
  vi.spyOn(aiLogsService, "list").mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; })).mockResolvedValueOnce([]);
  mount();
  await userEvent.selectOptions(screen.getByLabelText("Trạng thái demo"), "empty");
  await screen.findByText("Chưa có nhật ký");
  resolveOld(rows);
  await waitFor(() => expect(screen.queryByRole("table")).not.toBeInTheDocument());
});

it("shows the three failed trips with independent defaults and opens linked trip context", async () => {
  const user = userEvent.setup();
  mount();
  const tools = await screen.findByRole("table");
  await user.click(within(tools).getAllByRole("button")[0]);
  const drawer = screen.getByRole("dialog", { name: "Chi tiết nhật ký" });
  expect(within(drawer).getByText("2 trường nhạy cảm đã che")).toBeInTheDocument();
  expect(within(drawer).getByText(/Too many requests/)).toBeInTheDocument();
  expect(within(drawer).getByRole("link", { name: "Xem trang tích hợp" })).toHaveAttribute("href", "/admin/system?integration=rapidapi");
  await user.click(within(drawer).getByRole("button", { name: /TRIP-89835/ }));
  expect(screen.getByRole("dialog")).toHaveTextContent("Đà Lạt cuối tuần, ngân sách 3 triệu");
  await user.keyboard("{Escape}");
  await user.click(screen.getByRole("button", { name: "Xóa bộ lọc" }));
  const group = screen.getByRole("group", { name: "Trạng thái nhật ký" });
  await user.click(within(group).getByRole("button", { name: /Thành công/ }));
  expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(4);
  expect(screen.getByLabelText("Thời gian")).toHaveValue("168");
  expect(screen.getByText("TRIP-90412")).toBeInTheDocument();
  expect(screen.getByText("TRIP-90177")).toBeInTheDocument();
  expect(screen.getByText("TRIP-89835")).toBeInTheDocument();
});
it("copies only the request ID and reports clipboard failures truthfully", async () => {
  const user = userEvent.setup();
  mount();
  const table = await screen.findByRole("table");
  const trigger = within(table).getAllByRole("button")[0];
  const requestId = trigger.textContent!;
  await user.click(trigger);
  const copy = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
  await user.click(screen.getByRole("button", { name: "Sao chép request ID" }));
  expect(copy).toHaveBeenCalledWith(requestId);
  expect(screen.getByRole("button", { name: "Đã sao chép" })).toBeInTheDocument();
  copy.mockRejectedValueOnce(new Error("Denied"));
  await user.click(screen.getByRole("button", { name: "Sao chép request ID" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Clipboard chưa khả dụng");
});
it("honors the dashboard deep link into failed trips", async () => {
  render(<MemoryRouter initialEntries={["/admin/ai/logs?tab=trips&status=failed"]}><AILogsPage /></MemoryRouter>);
  const table = await screen.findByRole("table");
  expect(within(table).getAllByRole("row")).toHaveLength(4);
  expect(screen.getByRole("tab", { name: /Nhật ký tạo lịch trình/ })).toHaveAttribute("aria-selected", "true");
});
