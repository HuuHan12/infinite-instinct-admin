import { describe, expect, it } from "vitest";
import { aiLogsService, exportAILogsCsv, filterAILogs } from "./aiLogsService";
import type { AILogFilters } from "@/types/aiLogs";

const filters: AILogFilters = { kind: "tools", query: "", hours: 24, userId: "", tool: "", statuses: ["ERROR", "FORBIDDEN"] };
describe("AI log filtering and export", () => {
  it("combines filters, uses a reproducible clock and separates log types", async () => {
    const rows = await aiLogsService.list();
    const recent = filterAILogs(rows, filters);
    expect(recent).toHaveLength(62);
    expect(recent.every((row) => row.kind === "tools" && row.status !== "OK")).toBe(true);
    expect(filterAILogs(rows, { ...filters, hours: 48 }).length).toBeGreaterThan(recent.length);
    const user = recent[0];
    expect(filterAILogs(rows, { ...filters, query: user.requestId.toUpperCase(), userId: user.userId, tool: user.tool })).toEqual([user]);
    expect(filterAILogs(rows, { ...filters, statuses: [] })).toEqual([]);
    expect(filterAILogs(rows, { ...filters, kind: "trips" }).every((row) => row.tripId !== null)).toBe(true);
  });
  it("exports all matching rows with BOM, quoted cells and formula protection", async () => {
    const rows = filterAILogs(await aiLogsService.list(), filters);
    const csv = exportAILogsCsv(rows);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv.split("\r\n")).toHaveLength(rows.length + 1);
    expect(csv).not.toContain("inputSummary");
    expect(exportAILogsCsv([{ ...rows[0], userLabel: '=SUM(1,2)"' }])).toContain('"\'=SUM(1,2)"""');
  });
});

it("shares the failed trip queue with dashboard and filters all three over seven days", async () => {
  const { dashboardService } = await import("./dashboardService");
  const rows = await aiLogsService.list();
  const trips = filterAILogs(rows, { ...filters, kind: "trips", hours: 168, statuses: ["ERROR"] });
  expect(trips.map((row) => row.tripId)).toEqual(["TRIP-90412", "TRIP-90177", "TRIP-89835"]);
  const snapshot = await dashboardService.getSnapshot("7d");
  const queue = snapshot.actionQueue.find((item) => item.id === "act-ai-failed");
  expect(queue?.count).toBe(trips.length);
  expect(queue?.targetPath).toBe("/admin/ai/logs?tab=trips&status=failed");
  expect(rows[0].parameters).toMatchObject({ api_key: "[ĐÃ CHE]", email: "[ĐÃ CHE]" });
});
