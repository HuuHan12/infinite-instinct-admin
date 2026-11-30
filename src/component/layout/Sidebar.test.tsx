import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AppShell } from "./AppShell";
import { SidebarScrollArea } from "./SidebarScrollArea";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { TooltipProvider } from "@/component/ui/tooltip";
function mountShell(){return render(<ThemeProvider><AuthProvider><TooltipProvider><MemoryRouter initialEntries={["/admin/places"]}><Routes><Route path="/admin" element={<AppShell/>}><Route path="places" element={<p>Danh sách địa điểm</p>}/></Route></Routes></MemoryRouter></TooltipProvider></AuthProvider></ThemeProvider>);}
beforeEach(()=>localStorage.clear());
afterEach(()=>vi.useRealTimers());
it("collapses navigation while retaining links, labels, active route and persisted preference",async()=>{
 const user=userEvent.setup();const mounted=mountShell();
 await user.click(screen.getByRole("button",{name:"Thu gọn thanh điều hướng"}));
 expect(screen.getByRole("button",{name:"Mở rộng thanh điều hướng"})).toHaveAttribute("aria-expanded","false");
 const nav=screen.getByRole("navigation",{name:"Điều hướng quản trị"});
 expect(within(nav).getByRole("link",{name:"Địa điểm"})).toHaveAttribute("aria-current","page");
 expect(within(nav).getByRole("link",{name:"Khách sạn"})).toHaveAttribute("href","/admin/hotels");
 expect(localStorage.getItem("admin-sidebar-collapsed")).toBe("true");
 mounted.unmount();mountShell();
 expect(screen.getByRole("button",{name:"Mở rộng thanh điều hướng"})).toBeInTheDocument();
 await user.click(screen.getByRole("button",{name:"Mở rộng thanh điều hướng"}));
 expect(localStorage.getItem("admin-sidebar-collapsed")).toBe("false");
});
it("hides the scroll indicator after inactivity or leaving the sidebar",()=>{
 vi.useFakeTimers();const {unmount}=render(<SidebarScrollArea><a href="/admin">Tổng quan</a></SidebarScrollArea>);
 const nav=screen.getByRole("navigation");expect(nav).toHaveAttribute("data-scrolling","false");
 fireEvent.scroll(nav);expect(nav).toHaveAttribute("data-scrolling","true");
 act(()=>vi.advanceTimersByTime(850));expect(nav).toHaveAttribute("data-scrolling","false");
 fireEvent.scroll(nav);fireEvent.pointerLeave(nav);expect(nav).toHaveAttribute("data-scrolling","false");
 fireEvent.scroll(nav);unmount();expect(vi.getTimerCount()).toBe(0);
});
