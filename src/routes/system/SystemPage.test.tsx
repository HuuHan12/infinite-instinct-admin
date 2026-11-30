import { act, render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AuthProvider, DEMO_PROFILES } from "@/contexts/AuthContext";
import { hotelsService } from "@/services/hotelsService";
import { systemService } from "@/services/systemService";
import { usersService } from "@/services/usersService";
import SystemPage from "./SystemPage";
class ResizeObserverStub { observe(){} unobserve(){} disconnect(){} }
globalThis.ResizeObserver=ResizeObserverStub;
function mount(entry="/admin/system"){render(<AuthProvider><MemoryRouter initialEntries={[entry]}><SystemPage/></MemoryRouter></AuthProvider>);}
beforeEach(()=>{localStorage.clear();hotelsService.resetMockStore();usersService.resetMockStore();systemService.resetMockStore();});
afterEach(()=>vi.restoreAllMocks());
it("opens the linked Booking detail, pauses shared mock sync and closes with Escape",async()=>{
 const user=userEvent.setup(); mount("/admin/system?integration=rapidapi");
 const drawer=await screen.findByRole("dialog",{name:"Booking/RapidAPI"});
 expect(within(drawer).getByRole("link",{name:/Mở trong Khách sạn/})).toHaveAttribute("href","/admin/hotels?hotelId=htl-03");
 await user.click(within(drawer).getByRole("button",{name:"Tạm dừng đồng bộ mock"}));
 expect(await within(drawer).findByRole("button",{name:"Tiếp tục đồng bộ mock"})).toBeEnabled();
 expect(hotelsService.isBookingSyncPaused()).toBe(true);
 await user.click(within(drawer).getByRole("button",{name:"Tiếp tục đồng bộ mock"}));
 await waitFor(()=>expect(hotelsService.isBookingSyncPaused()).toBe(false));
 await waitFor(()=>expect(within(drawer).getByRole("button",{name:"Đóng"})).toBeEnabled());
 within(drawer).getByRole("button",{name:"Đóng"}).focus(); await user.keyboard("{Escape}");
 await waitFor(()=>expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
 expect(screen.getByRole("button",{name:"Làm mới"})).toHaveFocus();
});
it("shows probe failures, recovers and retains cached cards on load error",async()=>{
 const user=userEvent.setup();mount(); await screen.findByRole("button",{name:"Chi tiết OpenAI"});
 await user.selectOptions(screen.getByLabelText("Kết quả kiểm tra mẫu"),"failure");
 await user.click(screen.getByRole("button",{name:"Kiểm tra tất cả"}));
 await waitFor(()=>expect(screen.getAllByText("Mất kết nối")).toHaveLength(5));
 await user.selectOptions(screen.getByLabelText("Kết quả kiểm tra mẫu"),"success");
 await user.click(screen.getByRole("button",{name:"Kiểm tra tất cả"}));
 await waitFor(()=>expect(screen.getByRole("button",{name:"Kiểm tra tất cả"})).toBeEnabled());
 expect(screen.getAllByText("Mất kết nối")).toHaveLength(1);
 await user.selectOptions(screen.getByLabelText("Trạng thái demo"),"error");
 expect(await screen.findByRole("alert")).toHaveTextContent("Giữ số liệu cũ");
 expect(screen.getByRole("heading",{name:"OpenAI"})).toBeInTheDocument();
 await user.click(screen.getByRole("button",{name:"Thử lại"}));
 await waitFor(()=>expect(screen.queryByRole("alert")).not.toBeInTheDocument());
 await user.selectOptions(screen.getByLabelText("Trạng thái demo"),"empty");
 expect(await screen.findByText("Chưa có tích hợp")).toBeInTheDocument();
});
it("blocks data loading before a forbidden editor visits the route",()=>{
 localStorage.setItem("infinite-instinct-admin-session",JSON.stringify(DEMO_PROFILES.EDITOR));
 const read=vi.spyOn(systemService,"list");mount();
 expect(screen.getByRole("heading",{name:/không có quyền truy cập/})).toBeInTheDocument();
 expect(read).not.toHaveBeenCalled();
});

it("automatically probes only when the browser tab is visible",async()=>{
 const interval=vi.spyOn(window,"setInterval"); const probe=vi.spyOn(systemService,"check");
 const visibility=vi.spyOn(document,"visibilityState","get").mockReturnValue("hidden");
 mount(); await screen.findByRole("button",{name:"Chi tiết OpenAI"});
 const callback=interval.mock.calls.find(([,delay])=>delay===300000)?.[0];
 if(typeof callback!=="function")throw new Error("Missing 5-minute interval");
 act(()=>callback());expect(probe).not.toHaveBeenCalled();
 visibility.mockReturnValue("visible");act(()=>callback());
 await waitFor(()=>expect(probe).toHaveBeenCalledTimes(4));
 await waitFor(()=>expect(screen.getByText("Đã kiểm tra tự động các fixture.")).toBeInTheDocument());
});
