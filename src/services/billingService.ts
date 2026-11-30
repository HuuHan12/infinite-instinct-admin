import { BILLING_SNAPSHOT_AT, INITIAL_BILLING_ORDERS } from "@/mocks/billing";
import { usersService } from "@/services/usersService";
import { canManageRoute } from "@/config/permissions";
import type { BillingOrder, BillingPeriod, OrderFilters, RevenueDay, BillingAction, BillingActionKind } from "@/types/billing";
import type { ManagedUser, UserActor } from "@/types/users";
let orders = INITIAL_BILLING_ORDERS.map((o) => ({ ...o, reviewNotes: [...o.reviewNotes] }));
const busy = new Set<string>();
let actions: BillingAction[] = [];
function cloneOrders() { return orders.map((o) => ({ ...o, reviewNotes: o.reviewNotes.map((n) => ({ ...n })) })); }
export function billingRange(period: BillingPeriod, previous = false) {
  const snapshotEnd = Date.parse(BILLING_SNAPSHOT_AT);
  const days = period === "today" ? 1 : period === "7d" ? 7 : 30;
  const midnight = Date.parse(`${BILLING_SNAPSHOT_AT.slice(0, 10)}T00:00:00+07:00`);
  const offset = previous ? days * 86400000 : 0;
  const start = midnight - (days - 1) * 86400000 - offset;
  const end = previous ? midnight - offset + 86400000 - 1 : snapshotEnd;
  const fmt = (at: number) => new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }).format(at);
  return { start, end, days, label: `${fmt(start)} – ${fmt(end)}` };
}
export function filterBillingOrders(source: BillingOrder[], period: BillingPeriod, filters: OrderFilters, forRevenue = false, previous = false) {
  const { start, end } = billingRange(period, previous);
  const query = filters.query.trim().toLowerCase();
  return source.filter((o) => {
    const at = Date.parse(forRevenue ? o.confirmedAt ?? "" : o.createdAt);
    return at >= start && at <= end && (!query || [o.id, o.username, o.email ?? ""].some((v) => v.toLowerCase().includes(query))) &&
      (!filters.kind || o.kind === filters.kind) && (!filters.plan || o.plan === filters.plan) && (!filters.userId || o.userId === filters.userId) &&
      (forRevenue ? o.status === "CONFIRMED" : !filters.status || o.status === filters.status);
  }).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
export function billingRevenue(source: BillingOrder[], period: BillingPeriod, filters: OrderFilters, previous = false) {
  const range = billingRange(period, previous);
  const confirmed = filterBillingOrders(source, period, filters, true, previous).filter((o) => o.receivedVND !== null && o.receivedVND === o.dueVND);
  const unique = [...new Map(confirmed.map((o) => [o.paymentId, o])).values()];
  const key = (date: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(date));
  const series: RevenueDay[] = Array.from({ length: range.days }, (_, i) => {
    const at = range.start + i * 86400000;
    const dateKey = key(new Date(at).toISOString());
    const label = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit" }).format(at);
    const daily = unique.filter((o) => key(o.confirmedAt!) === dateKey);
    return { label, premium: daily.filter((o) => o.kind !== "UPGRADE" && o.plan === "PREMIUM").reduce((n, o) => n + o.receivedVND!, 0), pro: daily.filter((o) => o.kind !== "UPGRADE" && o.plan === "PRO").reduce((n, o) => n + o.receivedVND!, 0), upgradeFee: daily.filter((o) => o.kind === "UPGRADE").reduce((n, o) => n + o.receivedVND!, 0) };
  });
  return { totalVND: unique.reduce((n, o) => n + o.receivedVND!, 0), count: unique.length, series };
}
export interface BillingSnapshot { orders: BillingOrder[]; subscriptions: ManagedUser[]; }
function csvCell(value: unknown) { let text = String(value ?? ""); if (/^\s*[=+@-]/.test(text)) text = "'" + text; return `"${text.replaceAll('"', '""')}"`; }
export function billingCsv(rows: unknown[][]) { return "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n"); }
export const billingService = {
  snapshotAt: BILLING_SNAPSHOT_AT,
  getActions(orderId: string) { return actions.filter((a) => a.orderId === orderId).map((a) => ({ ...a })); },
  async act(params: { id: string; version: number; kind: BillingActionKind; reason: string; actor: UserActor }) {
    if (busy.has(params.id)) throw new Error("Đơn đang được cập nhật.");
    busy.add(params.id);
    try {
      await new Promise((resolve) => setTimeout(resolve, 180));
      const actor = usersService.getSnapshot().users.find((u) => u.id === params.actor.id);
      if (!actor || actor.status !== "ACTIVE" || !canManageRoute(actor.role, "/admin/billing")) throw new Error("Không đủ quyền đối soát.");
      const order = orders.find((o) => o.id === params.id);
      if (!order || order.version !== params.version) throw new Error("Đơn đã thay đổi. Làm mới rồi thử lại.");
      if (!["RECHECK", "REFUND_REQUEST", "SUPPLEMENT_REQUEST"].includes(params.kind)) throw new Error("Thao tác không hợp lệ.");
      const reason = params.reason.trim();
      if (params.kind !== "RECHECK" && (reason.length < 5 || reason.length > 500)) throw new Error("Lý do cần 5–500 ký tự.");
      if (params.kind !== "RECHECK" && order.status !== "REVIEW") throw new Error("Chỉ tạo yêu cầu cho đơn Cần đối soát.");
      if (params.kind !== "RECHECK" && actions.some((a) => a.orderId === order.id && a.kind !== "RECHECK")) throw new Error("Yêu cầu đối soát mô phỏng đã tồn tại cho đơn này.");
      const amount = params.kind === "REFUND_REQUEST" ? order.receivedVND : params.kind === "SUPPLEMENT_REQUEST" ? order.dueVND - (order.receivedVND ?? 0) : null;
      if (params.kind !== "RECHECK" && (!amount || amount <= 0)) throw new Error("Không có số tiền phù hợp để tạo yêu cầu.");
      const result = params.kind === "RECHECK" ? "Đã đọc lại trạng thái fixture; không có webhook mới. Trạng thái đơn giữ nguyên." : "Đã tạo yêu cầu nội bộ mô phỏng; chưa gửi payOS, chưa chuyển tiền hoặc tạo link thanh toán thật.";
      const entry: BillingAction = { id: `demo-action-${actions.length + 1}`, orderId: order.id, kind: params.kind, actor: actor.username, at: new Date().toISOString(), note: reason, amountVND: amount, result };
      actions.push(entry); order.version += 1;
      return { orders: cloneOrders(), action: { ...entry } };
    } finally { busy.delete(params.id); }
  },
  async list(scenario: "normal" | "empty" | "error" = "normal"): Promise<BillingSnapshot> {
    await new Promise((resolve) => setTimeout(resolve, 180));
    if (scenario === "error") throw new Error("Không tải được dữ liệu thanh toán (lỗi mô phỏng).");
    return scenario === "empty" ? { orders: [], subscriptions: [] } : { orders: cloneOrders(), subscriptions: usersService.getSnapshot().users.filter((u) => !u.internal) };
  },
  async addReviewNote(params: { id: string; version: number; reason: string; actor: UserActor }) {
    if (busy.has(params.id)) throw new Error("Đơn đang được cập nhật.");
    busy.add(params.id);
    try {
      await new Promise((resolve) => setTimeout(resolve, 160));
      const actor = usersService.getSnapshot().users.find((u) => u.id === params.actor.id);
      if (!actor || actor.status !== "ACTIVE" || !canManageRoute(actor.role, "/admin/billing")) throw new Error("Không đủ quyền ghi chú đối soát.");
      const order = orders.find((o) => o.id === params.id);
      if (!order || order.version !== params.version) throw new Error("Đơn đã thay đổi. Làm mới rồi thử lại.");
      if (order.status !== "REVIEW") throw new Error("Chỉ ghi chú đối soát cho đơn Cần đối soát.");
      const text = params.reason.trim();
      if (text.length < 5 || text.length > 500) throw new Error("Ghi chú cần 5–500 ký tự.");
      if (order.reviewNotes.some((n) => n.text === text)) throw new Error("Ghi chú này đã được lưu.");
      order.reviewNotes.push({ id: `${order.id}-note-${order.version}`, actor: params.actor.name, at: new Date().toISOString(), text });
      order.version += 1;
      return cloneOrders();
    } finally { busy.delete(params.id); }
  },
  resetMockStore() { orders = INITIAL_BILLING_ORDERS.map((o) => ({ ...o, reviewNotes: [] })); busy.clear(); actions = []; },
};
