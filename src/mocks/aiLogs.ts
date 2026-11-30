import type { AIActivityLog } from "@/types/aiLogs";

// Fixed demonstration clock: filtering stays reproducible after the fixture date.
export const AI_LOG_SNAPSHOT = "2026-11-30T20:00:00+07:00";
const USERS = ["user_lan92", "hoa_tran", "khach_1182", "minhk", "quynh.le", "bao.tran"];
const TOOLS = ["search_hotels", "create_itinerary", "get_billing_info", "search_hotels", "search_places", "get_billing_info"];
export const INITIAL_AI_LOGS: AIActivityLog[] = Array.from({ length: 132 }, (_, index) => {
  const kind = index < 90 ? "tools" : "trips";
  const n = kind === "tools" ? index : index - 90;
  const slot = n % 6;
  const status = n % 7 === 6 ? "OK" : slot === 2 || slot === 5 ? "FORBIDDEN" : "ERROR";
  const timeout = status === "ERROR" && slot === 1;
  return {
    id: `log-${index + 1}`,
    kind,
    requestId: `req_${(0x7f3a2c91 + index * 7919).toString(16)}`,
    createdAt: new Date(Date.parse(AI_LOG_SNAPSHOT) - (n * (kind === "tools" ? 20 : 40) + 12) * 60000).toISOString(),
    userId: `demo-user-${slot + 1}`,
    userLabel: USERS[slot],
    tool: kind === "tools" ? TOOLS[slot] : "create_itinerary",
    status,
    durationMs: status === "FORBIDDEN" ? 48 + n % 9 : timeout ? 30000 : 1204 + (n * 613) % 5000,
    errorCode: status === "OK" ? null : status === "FORBIDDEN" ? "PLAN_LIMIT" : timeout ? "UPSTREAM_TIMEOUT" : "PROVIDER_UNAVAILABLE",
    message: status === "OK" ? "Hoàn tất xử lý mô phỏng." : status === "FORBIDDEN" ? "Yêu cầu bị từ chối do hạn mức gói trong fixture." : timeout ? "Dịch vụ mẫu không phản hồi trong thời hạn 30 giây." : "Nguồn dữ liệu mẫu tạm không khả dụng.",
    tripId: kind === "trips" ? `trip_demo_${n + 1}` : null,
    destination: kind === "trips" ? ["Đà Lạt", "Hội An", "Hà Nội"][n % 3] : null,
    fallback: status === "OK" ? "Không cần fallback." : status === "FORBIDDEN" ? "Không chạy fallback khi yêu cầu không đủ quyền hoặc vượt hạn mức." : "Chưa khôi phục trong fixture; không có chuyến đi mới được tạo.",
    plan: slot === 2 ? "FREE" : "PREMIUM",
    sessionId: `ses_demo_${slot + 1}`,
    attempt: timeout ? 1 : 3,
    maxAttempts: timeout ? 1 : 3,
    provider: kind === "tools" && TOOLS[slot] === "search_hotels" ? "Booking/RapidAPI" : "AI Planner (fixture)",
    httpStatus: status === "OK" ? 200 : status === "FORBIDDEN" ? 403 : timeout ? 504 : 503,
    parameters: { city: "Hội An", checkin: "2026-12-12", nights: 2, guests: 2, api_key: "[ĐÃ CHE]", email: "[ĐÃ CHE]" },
    response: { status: status === "OK" ? 200 : status === "FORBIDDEN" ? 403 : timeout ? 504 : 503, message: status === "OK" ? "Completed" : "Demo request failed" },
    requestSummary: "Chuyến đi mẫu 3 ngày · 2 người",
    failedStep: status === "OK" ? null : kind === "trips" ? "create_itinerary" : TOOLS[slot],
    inputSummary: kind === "trips" ? "Chuyến đi mẫu 3 ngày · 2 người · nội dung tự do đã lược bỏ." : "Truy vấn mẫu theo địa điểm · thông tin liên hệ và token không được lưu trong fixture.",
  };
});

// Three unresolved trip examples; all other trip fixtures completed successfully.
const failedTrips = [
  { tripId: "TRIP-90412", destination: "Hội An", requestSummary: "Hội An 3 ngày, đi cùng trẻ nhỏ", tool: "create_itinerary", errorCode: "UPSTREAM_TIMEOUT", httpStatus: 504, createdAt: "2026-11-30T18:57:00+07:00", message: "create_itinerary: hết thời gian chờ", durationMs: 30000 },
  { tripId: "TRIP-90177", destination: "Hà Giang", requestSummary: "Hà Giang 4 ngày bằng xe máy", tool: "get_weather", errorCode: "PROVIDER_UNAVAILABLE", httpStatus: 503, createdAt: "2026-11-29T21:14:00+07:00", message: "get_weather: nguồn thời tiết mẫu không khả dụng", durationMs: 1204 },
  { tripId: "TRIP-89835", destination: "Đà Lạt", requestSummary: "Đà Lạt cuối tuần, ngân sách 3 triệu", tool: "search_hotels", errorCode: "RATE_LIMIT", httpStatus: 429, createdAt: "2026-11-28T08:40:00+07:00", message: "Nguồn Booking/RapidAPI trả về 429 · Vượt giới hạn tần suất", durationMs: 4120 },
];
for (const [index, row] of INITIAL_AI_LOGS.filter((log) => log.kind === "trips").entries()) {
  const failure = failedTrips[index];
  Object.assign(row, failure ?? {
    tripId: `TRIP-${89000 - index}`, status: "OK", errorCode: null, httpStatus: 200,
    createdAt: new Date(Date.parse(AI_LOG_SNAPSHOT) - (index + 3) * 3 * 3600000).toISOString(),
    message: "Hoàn tất tạo lịch trình mô phỏng.",
  });
  row.status = failure ? "ERROR" : "OK";
  if (failure) {
    row.userId = `demo-trip-user-${index + 1}`;
    row.userLabel = ["hoa_tran", "namnguyen", "linh.cafe"][index];
    row.plan = "PREMIUM";
  }
  row.attempt = failure?.httpStatus === 504 ? 1 : failure ? 3 : 1;
  row.maxAttempts = row.attempt;
  row.failedStep = failure?.tool ?? null;
  row.provider = row.tool === "search_hotels" ? "Booking/RapidAPI" : row.tool === "get_weather" ? "Weather fixture" : "AI Planner (fixture)";
  row.parameters = { city: row.destination, days: index === 1 ? 4 : 3, guests: 2, api_key: "[ĐÃ CHE]", email: "[ĐÃ CHE]" };
  row.response = { status: row.httpStatus, message: failure?.message ?? "Completed" };
  row.fallback = failure ? "Fallback mẫu không khôi phục được; chuyến đi vẫn thất bại và cần kiểm tra." : "Không cần fallback.";
}
// Correlate tool requests to the same trip IDs used by the itinerary table.
for (const [index, tripIndex] of [[0, 2], [1, 0], [3, 2]] as const) {
  const row = INITIAL_AI_LOGS[index];
  const trip = INITIAL_AI_LOGS[90 + tripIndex];
  row.tripId = trip.tripId;
  row.userId = trip.userId;
  row.userLabel = trip.userLabel;
  row.plan = trip.plan;
  row.attempt = trip.attempt;
  row.maxAttempts = trip.maxAttempts;
  row.destination = trip.destination;
  row.errorCode = trip.errorCode;
  row.httpStatus = trip.httpStatus;
  row.message = trip.message;
  row.requestSummary = trip.requestSummary;
  row.durationMs = trip.durationMs;
  row.parameters = { city: trip.destination, checkin: "2026-12-12", nights: 2, guests: 2, api_key: "[ĐÃ CHE]", email: "[ĐÃ CHE]" };
  row.response = { status: trip.httpStatus, message: trip.httpStatus === 429 ? "Too many requests" : "Request timed out" };
}
