import { PLAN_PRICES } from "@/config/billing";
export function proratedUpgradeVND(start: string, end: string, at: string): number {
  const duration = Date.parse(end) - Date.parse(start);
  const remaining = Date.parse(end) - Date.parse(at);
  if (!Number.isFinite(duration) || !Number.isFinite(remaining) || duration <= 0 || remaining <= 0 || remaining > duration) throw new Error("Kỳ nâng cấp không hợp lệ.");
  return Math.round((PLAN_PRICES.PRO - PLAN_PRICES.PREMIUM) * remaining / duration);
}
