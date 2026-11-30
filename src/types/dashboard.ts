export type DashboardPeriod = "today" | "7d" | "30d";
export type DashboardScenario = "normal" | "empty" | "error";

export interface RevenuePoint {
  label: string;
  premium: number;
  pro: number;
  upgradeFee: number;
}

export interface TripsPoint {
  label: string;
  succeeded: number;
  failed: number;
}

export interface ActionQueueItem {
  id: string;
  title: string;
  severity: "high" | "medium" | "low";
  severityLabel: "Cao" | "Trung bình" | "Thấp";
  count: number;
  targetPath: string;
}

export interface SystemHealthItem {
  id: string;
  label: string;
  statusText: string;
  tone: "healthy" | "warning" | "neutral";
  progressPercent?: number;
}

export interface LatestPlaceReport {
  id: string;
  code: string;
  placeName: string;
  issueType: string;
  severity: "high" | "medium" | "low";
  severityLabel: "Cao" | "Trung bình" | "Thấp";
  status: "pending" | "review";
  reportedAt: string;
}

export interface AdminActivityItem {
  id: string;
  actor: string;
  action: string;
  target: string;
  timeAgo: string;
}

export interface DashboardKPIs {
  totalUsers: number;
  newUsersInPeriod: number;
  tripsInPeriod: number;
  tripsDeltaPercent: number;
  tripsComparisonLabel: string;
  confirmedRevenueVND: number;
  revenueDeltaPercent: number;
  pendingReports: number;
  overdueReports48h: number;
}

export interface DashboardSnapshot {
  period: DashboardPeriod;
  dateRangeLabel: string;
  kpis: DashboardKPIs;
  revenueSeries: RevenuePoint[];
  tripsSeries: TripsPoint[];
  actionQueue: ActionQueueItem[];
  systemHealth: SystemHealthItem[];
  latestReports: LatestPlaceReport[];
  recentActivities: AdminActivityItem[];
}
