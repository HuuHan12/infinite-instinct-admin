import { TooltipProvider } from "@/component/ui/tooltip";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AppShell } from "@/component/layout/AppShell";
import { UnderConstructionPage } from "@/component/shared/UnderConstructionPage";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";

function renderShellAt(initialEntry: string) {
  return render(
    <ThemeProvider>
      <AuthProvider><TooltipProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/admin" element={<AppShell />}>
              <Route
                path="places/reports"
                element={
                  <UnderConstructionPage
                    title="Báo cáo thông tin sai"
                    group="Nội dung du lịch"
                    routePath="/admin/places/reports"
                    description="Trang kiểm duyệt báo cáo."
                  />
                }
              />
            </Route>
          </Routes>
        </MemoryRouter>
      </TooltipProvider></AuthProvider>
    </ThemeProvider>
  );
}

describe("AppShell navigation, breadcrumbs, drawer, popovers & theme toggle", () => {
  it("renders grouped sidebar, active nav link, and breadcrumb for nested route", () => {
    renderShellAt("/admin/places/reports");

    const breadcrumbNav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(breadcrumbNav).toHaveTextContent("Quản trị");
    expect(breadcrumbNav).toHaveTextContent("Nội dung du lịch");
    expect(breadcrumbNav).toHaveTextContent("Báo cáo thông tin sai");

    expect(screen.getByText("Chưa triển khai • Demo")).toBeInTheDocument();

    const activeLink = screen.getByRole("link", { name: /Báo cáo thông tin sai/i });
    expect(activeLink).toHaveAttribute("aria-current", "page");
  });

  it("opens mobile drawer, locks body scroll, and closes on Escape", async () => {
    const user = userEvent.setup();
    renderShellAt("/admin/places/reports");

    const menuBtn = screen.getByRole("button", { name: /Mở menu điều hướng/i });
    await user.click(menuBtn);

    expect(
      screen.getByRole("dialog", { name: /Menu điều hướng quản trị/i })
    ).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(document, { key: "Escape" });

    expect(
      screen.queryByRole("dialog", { name: /Menu điều hướng quản trị/i })
    ).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
  });

  it("opens demo search suggestions, mobile search toggle, and notification popover", async () => {
    const user = userEvent.setup();
    renderShellAt("/admin/places/reports");

    const searchInput = screen.getByRole("searchbox", {
      name: /Tìm nhanh trong bảng điều khiển/i,
    });
    await user.click(searchInput);
    expect(
      screen.getByRole("region", { name: /Gợi ý tìm kiếm demo/i })
    ).toBeInTheDocument();

    const mobileSearchToggle = screen.getByRole("button", { name: /Mở tìm kiếm/i });
    await user.click(mobileSearchToggle);
    expect(
      screen.getByRole("searchbox", { name: /Tìm nhanh trên thiết bị di động/i })
    ).toBeInTheDocument();

    const bellBtn = screen.getByRole("button", { name: /Thông báo hệ thống/i });
    await user.click(bellBtn);
    expect(screen.getByText("Thông báo cần xử lý")).toBeInTheDocument();
    expect(
      screen.getByText("7 báo cáo thông tin sai chờ xử lý")
    ).toBeInTheDocument();
  });

  it("toggles dark class on documentElement when clicking theme button", async () => {
    const user = userEvent.setup();
    renderShellAt("/admin/places/reports");

    const toggleBtn = screen.getByRole("button", { name: /giao diện tối/i });
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    await user.click(toggleBtn);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
});
