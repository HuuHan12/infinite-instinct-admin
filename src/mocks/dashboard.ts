import type {
  ActionQueueItem,
  AdminActivityItem,
  DashboardPeriod,
  DashboardSnapshot,
  LatestPlaceReport,
  RevenuePoint,
  SystemHealthItem,
  TripsPoint,
} from "@/types/dashboard";

const SHARED_ACTION_QUEUE: ActionQueueItem[] = [
  {
    id: "act-reports",
    title: "Báo cáo thông tin sai",
    severity: "high",
    severityLabel: "Cao",
    count: 7,
    targetPath: "/admin/places/reports?priority=high&status=pending",
  },
  {
    id: "act-stale-places",
    title: "Địa điểm quá 90 ngày chưa kiểm tra",
    severity: "medium",
    severityLabel: "Trung bình",
    count: 14,
    targetPath: "/admin/places?filter=stale-90d",
  },
  {
    id: "act-ai-failed",
    title: "Chuyến đi lỗi cần xử lý",
    severity: "high",
    severityLabel: "Cao",
    count: 3,
    targetPath: "/admin/ai/logs?status=failed",
  },
  {
    id: "act-index-pending",
    title: "Tác vụ chỉ mục đang chờ",
    severity: "low",
    severityLabel: "Thấp",
    count: 12,
    targetPath: "/admin/ai/index?status=pending",
  },
];

const SHARED_SYSTEM_HEALTH: SystemHealthItem[] = [
  {
    id: "sys-vector",
    label: "Chỉ mục vector (Qdrant)",
    statusText: "Hoạt động",
    tone: "healthy",
  },
  {
    id: "sys-index-queue",
    label: "Chờ cập nhật chỉ mục",
    statusText: "12 tác vụ",
    tone: "neutral",
  },
  {
    id: "sys-rapidapi",
    label: "Hạn mức RapidAPI",
    statusText: "68% (1.360/2.000)",
    tone: "healthy",
    progressPercent: 68,
  },
  {
    id: "sys-gemini",
    label: "Gemini AI Planner",
    statusText: "Hoạt động (420ms)",
    tone: "healthy",
  },
  {
    id: "sys-maps",
    label: "Places & Geocoding API",
    statusText: "Độ trễ nhẹ",
    tone: "warning",
  },
];

const SHARED_LATEST_REPORTS: LatestPlaceReport[] = [
  {
    id: "rep-01",
    code: "RP-2041",
    placeName: "Đỉnh Tà Xùa — Sống lưng khủng long",
    issueType: "Sai tọa độ điểm xuất phát",
    severity: "high",
    severityLabel: "Cao",
    status: "pending",
    reportedAt: "30/11 18:42",
  },
  {
    id: "rep-02",
    code: "RP-2040",
    placeName: "Làng cổ Đường Lâm",
    issueType: "Giờ mở cửa đã thay đổi",
    severity: "medium",
    severityLabel: "Trung bình",
    status: "pending",
    reportedAt: "30/11 17:15",
  },
  {
    id: "rep-03",
    code: "RP-2039",
    placeName: "Bãi Sao Phú Quốc",
    issueType: "Giá vé giữ xe không chính xác",
    severity: "high",
    severityLabel: "Cao",
    status: "pending",
    reportedAt: "28/11 15:20",
  },
  {
    id: "rep-04",
    code: "RP-2038",
    placeName: "Chợ đêm Đà Lạt",
    issueType: "Trùng lặp địa điểm trên bản đồ",
    severity: "medium",
    severityLabel: "Trung bình",
    status: "review",
    reportedAt: "28/11 11:05",
  },
  {
    id: "rep-05",
    code: "RP-2037",
    placeName: "Hang Múa — Ninh Bình",
    issueType: "Ảnh bìa cũ, cần cập nhật",
    severity: "low",
    severityLabel: "Thấp",
    status: "review",
    reportedAt: "27/11 20:10",
  },
];

const SHARED_ADMIN_ACTIVITIES: AdminActivityItem[] = [
  {
    id: "log-01",
    actor: "Minh Anh",
    action: "Duyệt cập nhật địa điểm",
    target: "Phố cổ Hội An",
    timeAgo: "12 phút trước",
  },
  {
    id: "log-02",
    actor: "Hoàng Nam",
    action: "Kích hoạt lại chỉ mục",
    target: "Cluster Miền Bắc #04",
    timeAgo: "38 phút trước",
  },
  {
    id: "log-03",
    actor: "Minh Anh",
    action: "Xử lý báo cáo RP-2036",
    target: "Đèo Mã Pí Lèng",
    timeAgo: "2 giờ trước",
  },
  {
    id: "log-04",
    actor: "Thảo Vy",
    action: "Ẩn bài blog vi phạm",
    target: "Review tour giá rẻ 0đ",
    timeAgo: "4 giờ trước",
  },
  {
    id: "log-05",
    actor: "Hệ thống",
    action: "Hoàn tất đối soát giao dịch",
    target: "VNPay Batch #1130",
    timeAgo: "6 giờ trước",
  },
];

// 7-day revenue sum = 18.742.000 đ (matches KPI exactly; 28/11 = 2.891.000 đ)
const REVENUE_7D: RevenuePoint[] = [
  { label: "24/11", premium: 1250000, pro: 860000, upgradeFee: 240000 }, // 2.350.000
  { label: "25/11", premium: 1340000, pro: 910000, upgradeFee: 265000 }, // 2.515.000
  { label: "26/11", premium: 1410000, pro: 960000, upgradeFee: 280000 }, // 2.650.000
  { label: "27/11", premium: 1480000, pro: 940000, upgradeFee: 295000 }, // 2.715.000
  { label: "28/11", premium: 1584000, pro: 995000, upgradeFee: 312000 }, // 2.891.000
  { label: "29/11", premium: 1490000, pro: 1020000, upgradeFee: 305000 }, // 2.815.000
  { label: "30/11", premium: 1466000, pro: 1040000, upgradeFee: 300000 }, // 2.806.000
];

// 7-day trips sum = 2.386 (2.318 succeeded + 68 failed)
const TRIPS_7D: TripsPoint[] = [
  { label: "24/11", succeeded: 295, failed: 9 },
  { label: "25/11", succeeded: 312, failed: 8 },
  { label: "26/11", succeeded: 328, failed: 11 },
  { label: "27/11", succeeded: 334, failed: 9 },
  { label: "28/11", succeeded: 362, failed: 12 },
  { label: "29/11", succeeded: 348, failed: 10 },
  { label: "30/11", succeeded: 339, failed: 9 },
];

// Today revenue sum = 2.806.000 đ
const REVENUE_TODAY: RevenuePoint[] = [
  { label: "00–04h", premium: 110000, pro: 75000, upgradeFee: 20000 },
  { label: "04–08h", premium: 165000, pro: 110000, upgradeFee: 35000 },
  { label: "08–12h", premium: 380000, pro: 270000, upgradeFee: 78000 },
  { label: "12–16h", premium: 425000, pro: 310000, upgradeFee: 92000 },
  { label: "16–20h", premium: 386000, pro: 275000, upgradeFee: 75000 },
];

// Today trips sum = 348 (339 succeeded + 9 failed)
const TRIPS_TODAY: TripsPoint[] = [
  { label: "00–04h", succeeded: 24, failed: 1 },
  { label: "04–08h", succeeded: 38, failed: 1 },
  { label: "08–12h", succeeded: 94, failed: 2 },
  { label: "12–16h", succeeded: 102, failed: 3 },
  { label: "16–20h", succeeded: 81, failed: 2 },
];

// 30-day revenue sum = 74.620.000 đ (6 periods x 5 days)
const REVENUE_30D: RevenuePoint[] = [
  { label: "01–05/11", premium: 5620000, pro: 3840000, upgradeFee: 1120000 },
  { label: "06–10/11", premium: 6150000, pro: 4120000, upgradeFee: 1240000 },
  { label: "11–15/11", premium: 6480000, pro: 4390000, upgradeFee: 1310000 },
  { label: "16–20/11", premium: 6820000, pro: 4510000, upgradeFee: 1380000 },
  { label: "21–25/11", premium: 7190000, pro: 4820000, upgradeFee: 1460000 },
  { label: "26–30/11", premium: 7490000, pro: 5110000, upgradeFee: 1570000 },
];

// 30-day trips sum = 9.870 (9.584 succeeded + 286 failed)
const TRIPS_30D: TripsPoint[] = [
  { label: "01–05/11", succeeded: 1380, failed: 44 },
  { label: "06–10/11", succeeded: 1490, failed: 46 },
  { label: "11–15/11", succeeded: 1564, failed: 49 },
  { label: "16–20/11", succeeded: 1640, failed: 51 },
  { label: "21–25/11", succeeded: 1715, failed: 47 },
  { label: "26–30/11", succeeded: 1795, failed: 49 },
];

export const MOCK_DASHBOARD_BY_PERIOD: Record<DashboardPeriod, DashboardSnapshot> = {
  today: {
    period: "today",
    dateRangeLabel: "30/11/2026",
    kpis: {
      totalUsers: 24850,
      newUsersInPeriod: 48,
      tripsInPeriod: 348,
      tripsDeltaPercent: 5.2,
      tripsComparisonLabel: "so với hôm qua",
      confirmedRevenueVND: 2806000,
      revenueDeltaPercent: 4.3,
      pendingReports: 7,
      overdueReports48h: 2,
    },
    revenueSeries: REVENUE_TODAY,
    tripsSeries: TRIPS_TODAY,
    actionQueue: SHARED_ACTION_QUEUE,
    systemHealth: SHARED_SYSTEM_HEALTH,
    latestReports: SHARED_LATEST_REPORTS,
    recentActivities: SHARED_ADMIN_ACTIVITIES,
  },
  "7d": {
    period: "7d",
    dateRangeLabel: "24/11–30/11/2026",
    kpis: {
      totalUsers: 24850,
      newUsersInPeriod: 312,
      tripsInPeriod: 2386,
      tripsDeltaPercent: 9.4,
      tripsComparisonLabel: "so với 7 ngày trước",
      confirmedRevenueVND: 18742000,
      revenueDeltaPercent: 6.1,
      pendingReports: 7,
      overdueReports48h: 2,
    },
    revenueSeries: REVENUE_7D,
    tripsSeries: TRIPS_7D,
    actionQueue: SHARED_ACTION_QUEUE,
    systemHealth: SHARED_SYSTEM_HEALTH,
    latestReports: SHARED_LATEST_REPORTS,
    recentActivities: SHARED_ADMIN_ACTIVITIES,
  },
  "30d": {
    period: "30d",
    dateRangeLabel: "01/11–30/11/2026",
    kpis: {
      totalUsers: 24850,
      newUsersInPeriod: 1284,
      tripsInPeriod: 9870,
      tripsDeltaPercent: 14.8,
      tripsComparisonLabel: "so với 30 ngày trước",
      confirmedRevenueVND: 74620000,
      revenueDeltaPercent: 12.5,
      pendingReports: 7,
      overdueReports48h: 2,
    },
    revenueSeries: REVENUE_30D,
    tripsSeries: TRIPS_30D,
    actionQueue: SHARED_ACTION_QUEUE,
    systemHealth: SHARED_SYSTEM_HEALTH,
    latestReports: SHARED_LATEST_REPORTS,
    recentActivities: SHARED_ADMIN_ACTIVITIES,
  },
};
