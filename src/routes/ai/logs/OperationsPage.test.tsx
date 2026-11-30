import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { AuthProvider, DEMO_PROFILES } from "@/contexts/AuthContext";
import AILogsPage from "./AILogsPage";
import { incidentsService } from "@/services/incidentsService";
import { usersService } from "@/services/usersService";
function mount(entry="/admin/ai/logs"){render(<AuthProvider><MemoryRouter initialEntries={[entry]}><AILogsPage/></MemoryRouter></AuthProvider>);}
beforeEach(()=>{localStorage.clear();usersService.resetMockStore();incidentsService.resetMockStore();});afterEach(()=>vi.restoreAllMocks());
it("shows business labels and allows assigned handling without changing the trip outcome",async()=>{
 const user=userEvent.setup();mount("/admin/ai/logs?tab=trips&trip=TRIP-89835");
 await user.click(await screen.findByRole("button",{name:"Mở hồ sơ cho TRIP-89835"}));
 const drawer=screen.getByRole("dialog");expect(within(drawer).getByText("Thông tin hỗ trợ kỹ thuật")).toBeInTheDocument();
 await user.selectOptions(within(drawer).getByLabelText("Tiến độ xử lý"),"IN_PROGRESS");await user.selectOptions(within(drawer).getByLabelText("Người phụ trách"),"adm-01");
 await user.type(within(drawer).getByLabelText("Ghi chú / lý do thay đổi (5–1.000 ký tự)"),"Tiếp nhận kiểm tra hạn mức nguồn");
 await user.click(within(drawer).getByRole("button",{name:"Lưu hồ sơ xử lý"}));
 expect(await within(drawer).findByRole("status")).toHaveTextContent("kết quả chuyến đi và nhật ký gốc giữ nguyên");
 await user.click(within(drawer).getByRole("button",{name:"Đóng"}));
 expect(screen.getByText("Chưa hoàn tất",{selector:"span"})).toBeInTheDocument();
});
it("keeps old data on load error, restores filters, and separates the empty state",async()=>{
 const user=userEvent.setup();mount();await screen.findByRole("table");
 await user.type(screen.getByLabelText("Tìm hồ sơ, chuyến đi hoặc bí danh"),"không-tồn-tại");
 expect(screen.getByText("Không có kết quả phù hợp")).toBeInTheDocument();
 await user.click(screen.getAllByRole("button",{name:"Xóa bộ lọc"})[0]);
 await user.click(screen.getByText("Dữ liệu mẫu & Hỗ trợ chuyên sâu"));
 await user.selectOptions(screen.getByLabelText("Kịch bản dữ liệu"),"error");
 expect(await screen.findByRole("alert")).toHaveTextContent("Giữ dữ liệu cũ");
 await user.click(screen.getByRole("button",{name:"Thử lại"}));await waitFor(()=>expect(screen.getByRole("button",{name:"Làm mới"})).toBeEnabled());
 await user.selectOptions(screen.getByLabelText("Kịch bản dữ liệu"),"empty");expect(await screen.findByText("Chưa có dữ liệu vận hành")).toBeInTheDocument();
});
it("blocks a moderator before reading data and keeps an editor read-only",async()=>{
 localStorage.setItem("infinite-instinct-admin-session",JSON.stringify(DEMO_PROFILES.MODERATOR));const spy=vi.spyOn(incidentsService,"list");mount();expect(screen.getByRole("heading",{name:/không có quyền/})).toBeInTheDocument();expect(spy).not.toHaveBeenCalled();
});
it("provides read-only incident details for an editor",async()=>{
 localStorage.setItem("infinite-instinct-admin-session",JSON.stringify(DEMO_PROFILES.EDITOR));const user=userEvent.setup();mount();
 await user.click((await screen.findAllByRole("button",{name:/Mở hồ sơ SC/}))[0]);const drawer=screen.getByRole("dialog");
 expect(within(drawer).getByLabelText("Tiến độ xử lý")).toBeDisabled();expect(within(drawer).queryByRole("button",{name:"Lưu hồ sơ xử lý"})).not.toBeInTheDocument();
});

it("saves operational configuration through the form and restores focus after discarding edits",async()=>{
 const user=userEvent.setup();mount();await screen.findByRole("table");
 await user.click(screen.getByRole("button",{name:"Cấu hình vận hành"}));const config=screen.getByRole("dialog",{name:"Cấu hình vận hành"});
 await user.clear(within(config).getByLabelText("Ngưỡng cảnh báo quá hạn (giờ)"));await user.type(within(config).getByLabelText("Ngưỡng cảnh báo quá hạn (giờ)"),"12");
 await user.type(within(config).getByLabelText("Lý do thay đổi"),"Điều chỉnh ngưỡng xử lý trong phiên");await user.click(within(config).getByRole("button",{name:"Lưu cấu hình"}));
 await waitFor(()=>expect(screen.queryByRole("dialog")).not.toBeInTheDocument());expect(screen.getByText(/hồ sơ quá 12 giờ/)).toBeInTheDocument();
 const opener=screen.getAllByRole("button",{name:/Mở hồ sơ SC/})[0];await user.click(opener);const drawer=screen.getByRole("dialog");
 await user.type(within(drawer).getByLabelText("Ghi chú / lý do thay đổi (5–1.000 ký tự)"),"Ghi chú chưa lưu");await user.click(within(drawer).getByRole("button",{name:"Đóng hồ sơ sự cố"}));
 await user.click(screen.getByRole("button",{name:"Bỏ thay đổi và đóng"}));await waitFor(()=>expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
 await waitFor(()=>expect(opener).toHaveFocus());
});
