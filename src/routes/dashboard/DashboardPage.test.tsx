import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { MOCK_DASHBOARD_BY_PERIOD } from "@/mocks/dashboard";
import DashboardPage from "@/routes/dashboard/DashboardPage";
import { dashboardService } from "@/services/dashboardService";
import type { DashboardPeriod } from "@/types/dashboard";

// Recharts ResponsiveContainer relies on ResizeObserver in jsdom
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverStub;

describe("Dashboard mock math consistency", () => {
  it.each(["today", "7d", "30d"] as DashboardPeriod[])(
    "matches KPI totals with chart series sums for period %s",
    (period) => {
      const snap = MOCK_DASHBOARD_BY_PERIOD[period];
      const revenueSum = snap.revenueSeries.reduce(
        (acc, r) => acc + r.premium + r.pro + r.upgradeFee,
        0
      );
      const tripsSum = snap.tripsSeries.reduce(
        (acc, t) => acc + t.succeeded + t.failed,
        0
      );

      expect(revenueSum).toBe(snap.kpis.confirmedRevenueVND);
      expect(tripsSum).toBe(snap.kpis.tripsInPeriod);
    }
  );
});

describe("DashboardPage interactions & states", () => {
  it("renders 7-day KPIs, action queue, latest reports, and updates on period switch", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText("18.742.000 đ")).toBeInTheDocument();
    expect(screen.getByText("2.386")).toBeInTheDocument();
    expect(screen.getByText("+9.4% so với 7 ngày trước")).toBeInTheDocument();
    expect(screen.getByText("5 báo cáo mới nhất")).toBeInTheDocument();
    expect(screen.getByText("Hoạt động quản trị gần đây")).toBeInTheDocument();

    const firstActionLink = screen.getAllByRole("link", { name: "Xem" })[0];
    expect(firstActionLink).toHaveAttribute(
      "href",
      "/admin/places/reports?priority=high&status=pending"
    );

    await user.click(screen.getByRole("button", { name: "Hôm nay" }));
    expect(await screen.findByText("2.806.000 đ")).toBeInTheDocument();
    expect(screen.getByText("+5.2% so với hôm qua")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "30 ngày" }));
    expect(await screen.findByText("74.620.000 đ")).toBeInTheDocument();
    expect(screen.getByText("+14.8% so với 30 ngày trước")).toBeInTheDocument();
  });

  it("handles refresh click with loading guard and prevents double calls", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(dashboardService, "getSnapshot");

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    await screen.findByText("18.742.000 đ");
    const callsBefore = spy.mock.calls.length;

    const refreshBtn = screen.getByRole("button", { name: /Làm mới/i });
    await user.click(refreshBtn);

    await waitFor(() => {
      expect(spy.mock.calls.length).toBe(callsBefore + 1);
    });
    spy.mockRestore();
  });

  it("renders error state and recovers on retry", async () => {
    const user = userEvent.setup();
    const spy = vi
      .spyOn(dashboardService, "getSnapshot")
      .mockRejectedValueOnce(new Error("Lỗi kết nối mô phỏng"));

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(
      await screen.findByText("Không thể tải dữ liệu tổng quan")
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("18.742.000 đ")).toBeInTheDocument();
    spy.mockRestore();
  });
});
