import type { BillingPeriod } from "./billing";
export type IntegrationId = "openai" | "weather" | "booking" | "payos";
export type IntegrationHealth = "healthy" | "degraded" | "offline";
export interface IntegrationCheck { id: string; at: string; ok: boolean; latencyMs: number; httpStatus: number; message: string; }
export interface IntegrationUsage { label: string; value: number; }
export interface Integration {
  id: IntegrationId; name: string; initials: string; description: string; endpoint: string;
  keyLabel: string; health: IntegrationHealth; check: IntegrationCheck; history: IntegrationCheck[];
  usageLabel: string; used: number; limit: number; unit: string; resetLabel: string;
  latencyMs: number; impact: string; usage: Record<BillingPeriod, IntegrationUsage[]>;
}
export interface IntegrationSnapshot { services: Integration[]; bookingPaused: boolean; affectedHotels: Array<{id:string;name:string;error:string}>; }
