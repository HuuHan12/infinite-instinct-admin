import { aiLogsService } from "@/services/aiLogsService";
import * as React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "@/component/layout/AppShell";
import { ForbiddenPage } from "@/component/shared/ForbiddenPage";
import { TooltipProvider } from "@/component/ui/tooltip";
import { canAccessRoute, getRoutePolicy } from "@/config/permissions";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import LoginPage from "@/routes/auth/LoginPage";

function RoleSwitcherHelper() {
  const { switchDemoRole, setMockAuthStatus, role, authStatus } = useAuth();
  return (
    <div data-testid="auth-helper">
      <span data-testid="current-role">{role ?? "NONE"}</span>
      <span data-testid="auth-status">{authStatus}</span>
      <button type="button" onClick={() => switchDemoRole("ADMIN")}>
        Switch ADMIN
      </button>
      <button type="button" onClick={() => switchDemoRole("MODERATOR")}>
        Switch MODERATOR
      </button>
      <button type="button" onClick={() => setMockAuthStatus("loading")}>
        Set Loading
      </button>
      <button type="button" onClick={() => setMockAuthStatus("unauthenticated")}>
        Expire Session
      </button>
    </div>
  );
}

function renderWithAppShell(
  initialEntries: string[],
  billingMountSpy?: () => void
) {
  function BillingStub() {
    React.useEffect(() => {
      billingMountSpy?.();
    }, []);
    return <div>Billing Content Loaded</div>;
  }

  function ProtectedStub({ children }: { children: React.ReactNode }) {
    const { authStatus } = useAuth();
    if (authStatus === "loading") {
      return <div aria-label="Đang kiểm tra phiên đăng nhập">Loading session...</div>;
    }
    if (authStatus === "unauthenticated") {
      return <LoginPage />;
    }
    return <>{children}</>;
  }

  return render(
    <ThemeProvider>
      <AuthProvider>
        <TooltipProvider>
          <MemoryRouter initialEntries={initialEntries}>
            <RoleSwitcherHelper />
            <Routes>
              <Route path="/auth/login" element={<LoginPage />} />
              <Route
                path="/admin"
                element={
                  <ProtectedStub>
                    <AppShell />
                  </ProtectedStub>
                }
              >
                <Route index element={<div>Dashboard Stub</div>} />
                <Route path="billing" element={<BillingStub />} />
                <Route path="places" element={<div>Places Stub</div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

describe("403 ForbiddenPage, centralized permissions & route guard", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("centralizes route policy and reports undefined routes explicitly", () => {
    expect(canAccessRoute("ADMIN", "/admin/billing")).toBe(true);
    expect(canAccessRoute("MODERATOR", "/admin/billing")).toBe(false);
    expect(canAccessRoute("MODERATOR", "/admin")).toBe(true);

    const unknown = getRoutePolicy("/admin/unknown-route");
    expect(unknown.defined).toBe(false);
    expect(canAccessRoute("ADMIN", "/admin/unknown-route")).toBe(false);
  });

  it("allows ADMIN on /admin/billing and immediately blocks & unmounts when switching to MODERATOR", async () => {
    const user = userEvent.setup();
    const mountSpy = vi.fn();
    renderWithAppShell(["/admin/billing"], mountSpy);

    expect(await screen.findByText("Billing Content Loaded")).toBeInTheDocument();
    expect(mountSpy).toHaveBeenCalledTimes(1);

    // Switch role to MODERATOR -> Billing unmounts, 403 renders, sidebar hides Billing
    await user.click(screen.getByRole("button", { name: "Switch MODERATOR" }));
    expect(screen.queryByText("Billing Content Loaded")).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Bạn không có quyền truy cập trang này" })
    ).toBeInTheDocument();
    const main = screen.getByRole("main");
    expect(within(main).getByText(/Gói dịch vụ & Giao dịch/i)).toBeInTheDocument();
    expect(within(main).getByText("ADMIN")).toBeInTheDocument();
    expect(within(main).getByText("MODERATOR")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Gói dịch vụ & Giao dịch/i })
    ).not.toBeInTheDocument();
  });

  it("blocks direct URL access for MODERATOR without mounting blocked page, supports return button & request access modal", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      "infinite-instinct-admin-session",
      JSON.stringify({ roleKey: "MODERATOR" })
    );
    const mountSpy = vi.fn();
    renderWithAppShell(["/admin/billing"], mountSpy);

    expect(
      await screen.findByRole("heading", {
        name: "Bạn không có quyền truy cập trang này",
      })
    ).toBeInTheDocument();
    // Blocked route NEVER mounted or fetched data
    expect(mountSpy).not.toHaveBeenCalled();

    // Request access modal copies text and does NOT elevate role
    await user.click(
      screen.getByRole("button", { name: "Yêu cầu quyền truy cập" })
    );
    const modal = screen.getByRole("dialog", {
      name: /Hướng dẫn yêu cầu quyền truy cập/i,
    });
    await user.type(
      within(modal).getByLabelText("Lý do cần truy cập"),
      "Cần đối soát hóa đơn tháng 11"
    );
    await user.click(
      within(modal).getByRole("button", { name: "Sao chép nội dung yêu cầu" })
    );
    expect(within(modal).getByText("Đã sao chép")).toBeInTheDocument();
    expect(screen.getByTestId("current-role")).toHaveTextContent("MODERATOR");
    await user.click(within(modal).getByRole("button", { name: "Đóng" }));

    // Return to Dashboard
    await user.click(screen.getByRole("button", { name: "Về trang Tổng quan" }));
    expect(await screen.findByText("Dashboard Stub")).toBeInTheDocument();
  });

  it("handles loading and expired session states without flashing protected content", async () => {
    const user = userEvent.setup();
    const mountSpy = vi.fn();
    renderWithAppShell(["/admin/billing"], mountSpy);

    expect(await screen.findByText("Billing Content Loaded")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Set Loading" }));
    expect(screen.getByLabelText("Đang kiểm tra phiên đăng nhập")).toBeInTheDocument();
    expect(screen.queryByText("Billing Content Loaded")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Expire Session" }));
    expect(screen.queryByText("Billing Content Loaded")).not.toBeInTheDocument();
    expect(screen.getByTestId("auth-status")).toHaveTextContent("unauthenticated");
  });

  it("renders explicit message when route policy is undefined", () => {
    render(
      <MemoryRouter>
        <ForbiddenPage currentRole="ADMIN" pathname="/admin/undefined-page" />
      </MemoryRouter>
    );
    expect(
      screen.getByText(/chưa được định nghĩa chính sách phân quyền/i)
    ).toBeInTheDocument();
  });
});

it("hides forbidden notification destinations without reading their log counts", async () => {
  localStorage.clear();
  const user = userEvent.setup();
  const spy = vi.spyOn(aiLogsService, "getFailedTrips");
  renderWithAppShell(["/admin"]);
  await user.click(screen.getByRole("button", { name: "Switch MODERATOR" }));
  spy.mockClear();
  await user.click(screen.getByRole("button", { name: "Thông báo hệ thống (Demo)" }));
  expect(spy).not.toHaveBeenCalled();
  expect(screen.queryByText("Cần kiểm tra log mô hình & fallback")).not.toBeInTheDocument();
  spy.mockRestore();
});
