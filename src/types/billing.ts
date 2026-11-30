export type BillingPeriod = "today" | "7d" | "30d";
export type OrderStatus = "CONFIRMED" | "PENDING" | "EXPIRED" | "CANCELLED" | "REVIEW";
export type OrderKind = "NEW" | "RENEWAL" | "UPGRADE";
export interface BillingOrder {
  id: string; userId: string; username: string; email: string | null;
  kind: OrderKind; plan: "PREMIUM" | "PRO"; status: OrderStatus;
  listedVND: number; dueVND: number; receivedVND: number | null;
  createdAt: string; confirmedAt: string | null;
  periodStart: string; periodEnd: string;
  paymentId: string; bankReference: string | null;
  reviewNotes: Array<{ id: string; actor: string; at: string; text: string }>;
  version: number;
}
export interface OrderFilters { query: string; kind: string; plan: string; status: string; userId: string; }
export interface RevenueDay { label: string; premium: number; pro: number; upgradeFee: number; }

export type BillingActionKind = "RECHECK" | "REFUND_REQUEST" | "SUPPLEMENT_REQUEST";
export interface BillingAction {
  id: string; orderId: string; kind: BillingActionKind; actor: string; at: string;
  note: string; amountVND: number | null; result: string;
}
