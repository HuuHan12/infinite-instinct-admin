import { aiLogsService } from "@/services/aiLogsService";
import { MOCK_DASHBOARD_BY_PERIOD } from "@/mocks/dashboard";
import { placeReportsService } from "@/services/placeReportsService";
import type {
  DashboardPeriod,
  DashboardScenario,
  DashboardSnapshot,
} from "@/types/dashboard";

const delay = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms));

export const dashboardService = {
  async getSnapshot(
    period: DashboardPeriod,
    scenario: DashboardScenario = "normal"
  ): Promise<DashboardSnapshot> {
    await delay(200);

    if (scenario === "error") {
      throw new Error(
        "Không thể tải dữ liệu tổng quan (kịch bản lỗi mô phỏng). Vui lòng thử lại."
      );
    }

    const base = MOCK_DASHBOARD_BY_PERIOD[period];

    if (scenario === "empty") {
      return {
        ...base,
        kpis: {
          ...base.kpis,
          newUsersInPeriod: 0,
          tripsInPeriod: 0,
          tripsDeltaPercent: 0,
          confirmedRevenueVND: 0,
          revenueDeltaPercent: 0,
          pendingReports: 0,
          overdueReports48h: 0,
        },
        revenueSeries: [],
        tripsSeries: [],
        actionQueue: base.actionQueue.map((item) => ({ ...item, count: 0 })),
        latestReports: [],
        recentActivities: [],
      };
    }

    const reportCounts = placeReportsService.getReportCounts();

    return {
      ...base,
      kpis: {
        ...base.kpis,
        pendingReports: reportCounts.pending,
        overdueReports48h: reportCounts.overdue48h,
      },
      revenueSeries: base.revenueSeries.map((r) => ({ ...r })),
      tripsSeries: base.tripsSeries.map((t) => ({ ...t })),
      actionQueue: base.actionQueue.map((a) =>
        a.id === "act-reports" ? { ...a, count: reportCounts.pending } : a.id === "act-ai-failed" ? { ...a, count: aiLogsService.getFailedTrips().length, targetPath: "/admin/ai/logs?tab=trips&status=failed" } : { ...a }
      ),
      systemHealth: base.systemHealth.map((s) => ({ ...s })),
      latestReports: base.latestReports.map((r) => ({ ...r })),
      recentActivities: base.recentActivities.map((a) => ({ ...a })),
    };
  },
};
