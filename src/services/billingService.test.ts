import { beforeEach, expect, it } from "vitest";
import { billingService, billingRevenue, filterBillingOrders, billingCsv } from "./billingService";
import { usersService } from "./usersService";
import { proratedUpgradeVND } from "@/lib/billingMath";
const filters = { query: "", kind: "", plan: "", status: "", userId: "" };
beforeEach(() => { billingService.resetMockStore(); usersService.resetMockStore(); });
it("prorates the price difference and rejects expired or invalid periods", () => {
  expect(proratedUpgradeVND("2026-11-01T00:00:00Z", "2026-12-01T00:00:00Z", "2026-11-16T00:00:00Z")).toBe(50000);
  expect(() => proratedUpgradeVND("bad", "bad", "bad")).toThrow();
  expect(() => proratedUpgradeVND("2026-11-01", "2026-12-01", "2026-12-01")).toThrow();
});
it("counts only confirmed actual receipts and counts upgrade fees once, even with duplicate callbacks", async () => {
  const { orders } = await billingService.list();
  const seeds = orders.slice(0, 7);
  const result = billingRevenue(seeds, "7d", filters);
  expect(result.totalVND).toBe(219000);
  expect(result.count).toBe(3);
  expect(result.series.reduce((n, day) => n + day.premium + day.pro + day.upgradeFee, 0)).toBe(219000);
  expect(billingRevenue([...seeds, { ...seeds[0], id: "duplicate-order" }], "7d", filters).totalVND).toBe(219000);
  expect(seeds[2].receivedVND).toBe(150000);
  expect(seeds[2].status).toBe("REVIEW");
});
it("uses creation dates for orders and confirmation dates for revenue and combines filters", async () => {
  const { orders } = await billingService.list();
  const boundary = { ...orders[0], createdAt: "2026-11-23T23:59:00+07:00", confirmedAt: "2026-11-24T00:01:00+07:00" };
  expect(filterBillingOrders([boundary], "7d", filters)).toHaveLength(0);
  expect(billingRevenue([boundary], "7d", filters).count).toBe(1);
  expect(filterBillingOrders(orders, "7d", { ...filters, query: orders[0].id.toLowerCase(), kind: "UPGRADE", userId: orders[0].userId })).toEqual([orders[0]]);
});
it("saves review notes with concurrency protection without confirming money or changing subscriptions", async () => {
  const { orders } = await billingService.list();
  const order = orders[2];
  const beforeUsers = usersService.getSnapshot().users;
  const params = { id: order.id, version: order.version, reason: "Đã kiểm tra sai lệch số tiền mẫu", actor: { id: "adm-01", name: "Minh Anh" } };
  const first = billingService.addReviewNote(params);
  await expect(billingService.addReviewNote(params)).rejects.toThrow("đang được cập nhật");
  const updated = (await first).find((o) => o.id === order.id)!;
  expect(updated).toMatchObject({ status: "REVIEW", dueVND: 199000, receivedVND: 150000, confirmedAt: null });
  expect(updated.reviewNotes).toHaveLength(1);
  expect(usersService.getSnapshot().users).toEqual(beforeUsers);
  await expect(billingService.addReviewNote(params)).rejects.toThrow("đã thay đổi");
  await expect(billingService.addReviewNote({ ...params, version: updated.version, actor: { id: "mod-01", name: "Mod" } })).rejects.toThrow("Không đủ quyền");
});
it("exports quoted Vietnamese CSV with BOM and neutralizes spreadsheet formulas", () => {
  const text = billingCsv([["Tên", "Tiền"], ['=SUM(1,2)"', null]]);
  expect(text.startsWith("\uFEFF")).toBe(true);
  expect(text).toContain('"\'=SUM(1,2)"""');
  expect(text).toContain('""');
});

it("creates deduplicated mock reconciliation requests without changing paid totals or subscriptions", async () => {
 const before = await billingService.list();
 let order = before.orders.find((o) => o.id === "II-24115")!;
 const subscriptions = before.subscriptions;
 const actor = { id: "adm-01", name: "Minh Anh" };
 const result = await billingService.act({ id: order.id, version: order.version, kind: "SUPPLEMENT_REQUEST", reason: "Thiếu tiền theo fixture mẫu", actor });
 expect(result.action.amountVND).toBe(49000);
 order = result.orders.find((o) => o.id === order.id)!;
 expect(order.status).toBe("REVIEW"); expect(order.receivedVND).toBe(150000);expect(order.confirmedAt).toBeNull();
 await expect(billingService.act({ id: order.id, version: order.version, kind: "SUPPLEMENT_REQUEST", reason: "Tạo lại yêu cầu cũ", actor })).rejects.toThrow("đã tồn tại");
 const refreshed = await billingService.act({ id: order.id, version: order.version, kind: "RECHECK", reason: "", actor });
 expect(refreshed.orders.find((o) => o.id === order.id)?.status).toBe("REVIEW");
 expect((await billingService.list()).subscriptions).toEqual(subscriptions);
});
