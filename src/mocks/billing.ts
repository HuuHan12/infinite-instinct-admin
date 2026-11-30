import { PLAN_PRICES } from "@/config/billing";
import { proratedUpgradeVND } from "@/lib/billingMath";
import { INITIAL_MANAGED_USERS } from "@/mocks/users";
import type { BillingOrder, OrderStatus } from "@/types/billing";
export const BILLING_SNAPSHOT_AT = "2026-11-30T20:00:00+07:00";
const customers = INITIAL_MANAGED_USERS.filter((u) => !u.internal);
const seedTimes = ["2026-11-30T18:52:00+07:00", "2026-11-30T16:20:00+07:00", "2026-11-30T11:07:00+07:00", "2026-11-30T10:41:00+07:00", "2026-11-29T22:15:00+07:00", "2026-11-29T20:03:00+07:00", "2026-11-29T09:30:00+07:00"];
const seedStatuses: OrderStatus[] = ["CONFIRMED", "CONFIRMED", "REVIEW", "PENDING", "CONFIRMED", "EXPIRED", "CANCELLED"];
export const INITIAL_BILLING_ORDERS: BillingOrder[] = Array.from({ length: 190 }, (_, i) => {
  const user = i === 0 ? customers.find((u) => u.id === "usr-ductrung")! : i === 1 ? customers.find((u) => u.id === "usr-lananh")! : customers[i % customers.length];
  const createdAt = seedTimes[i] ?? new Date(Date.parse(BILLING_SNAPSHOT_AT) - (i - 4) * 8 * 3600000).toISOString();
  const kind = i === 0 || i === 4 || i > 6 && i % 7 === 0 ? "UPGRADE" : i === 1 || i === 6 || i % 3 === 1 ? "RENEWAL" : "NEW";
  const plan = kind === "UPGRADE" || i === 2 || i % 3 === 0 ? "PRO" : "PREMIUM";
  const status: OrderStatus = seedStatuses[i] ?? (i % 13 === 0 ? "REVIEW" : i % 11 === 0 ? "PENDING" : i % 9 === 0 ? "EXPIRED" : i % 8 === 0 ? "CANCELLED" : "CONFIRMED");
  const at = Date.parse(createdAt);
  const periodStart = new Date(kind === "UPGRADE" ? at - (10 + i % 10) * 86400000 : at).toISOString();
  const periodEnd = new Date(Date.parse(periodStart) + 30 * 86400000).toISOString();
  const dueVND = kind === "UPGRADE" ? proratedUpgradeVND(periodStart, periodEnd, createdAt) : PLAN_PRICES[plan];
  return { id: `II-${24117 - i}`, userId: user.id, username: user.username, email: user.email,
    kind, plan, status, listedVND: PLAN_PRICES[plan], dueVND,
    receivedVND: status === "CONFIRMED" ? dueVND : status === "REVIEW" ? i === 2 ? 150000 : Math.max(1000, dueVND - 20000) : null,
    createdAt, confirmedAt: status === "CONFIRMED" ? new Date(at + 120000).toISOString() : null,
    periodStart, periodEnd, paymentId: `payos_demo_${i + 1}`, bankReference: ["CONFIRMED", "REVIEW"].includes(status) ? `ACB_DEMO_${i + 1}` : null,
    reviewNotes: [], version: 1,
  };
});
