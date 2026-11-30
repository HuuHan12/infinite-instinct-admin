import { redactLogJson } from "@/lib/logRedaction";
import { AI_LOG_SNAPSHOT, INITIAL_AI_LOGS } from "@/mocks/aiLogs";
import type { AIActivityLog, AILogFilters, AILogScenario } from "@/types/aiLogs";

export function filterAILogs(rows: AIActivityLog[], filters: AILogFilters, includeStatus = true) {
  const query = filters.query.trim().toLocaleLowerCase("vi");
  const end = Date.parse(AI_LOG_SNAPSHOT);
  return rows.filter((row) => row.kind === filters.kind &&
    Date.parse(row.createdAt) <= end && Date.parse(row.createdAt) >= end - filters.hours * 3600000 &&
    (!filters.userId || row.userId === filters.userId) &&
    (!filters.tool || row.tool === filters.tool) &&
    (!includeStatus || filters.statuses.includes(row.status)) &&
    (!query || [row.requestId, row.userId, row.userLabel, row.tripId ?? "", row.requestSummary].some((value) => value.toLocaleLowerCase("vi").includes(query)))
  ).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

function csvCell(value: string | number) {
  let text = String(value);
  if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
  return `"${text.replaceAll('"', '""')}"`;
}
export function exportAILogsCsv(rows: AIActivityLog[]) {
  return "\uFEFF" + [
    ["Thời gian (ISO)", "Request ID", "Người dùng (bí danh)", "Công cụ", "Trạng thái", "Thời lượng (ms)", "Mã lỗi", "Chuyến đi", "Yêu cầu mẫu", "Bước lỗi"],
    ...rows.map((row) => [row.createdAt, row.requestId, row.userLabel, row.tool, row.status, row.durationMs, row.errorCode ?? "", row.tripId ?? "", row.requestSummary, row.failedStep ?? ""]),
  ].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

export const aiLogsService = {
  snapshot: AI_LOG_SNAPSHOT,
  getFailedTrips() {
    return INITIAL_AI_LOGS.filter((row) => row.kind === "trips" && row.status !== "OK").map((row) => ({ ...row, parameters: redactLogJson(row.parameters).value, response: redactLogJson(row.response).value }));
  },
  async list(scenario: AILogScenario = "normal"): Promise<AIActivityLog[]> {
    await new Promise((resolve) => setTimeout(resolve, 180));
    if (scenario === "error") throw new Error("Không thể cập nhật nhật ký (lỗi mô phỏng).");
    return scenario === "empty" ? [] : INITIAL_AI_LOGS.map((row) => ({ ...row, parameters: redactLogJson(row.parameters).value, response: redactLogJson(row.response).value }));
  },
};
