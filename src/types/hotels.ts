import type { ImageCredit } from "@/types/media";
export type HotelSource = "booking_rapidapi" | "manual";

export type HotelVisibilityStatus = "active" | "hidden";

export type HotelSyncStatus = "never" | "running" | "succeeded" | "failed";

export type HotelStatusFilter =
  | "all"
  | "active"
  | "hidden"
  | "sync_failed"
  | "sync_never";

export type CacheSyncOutcome = "succeeded" | "partial" | "failed";

export type CacheSyncScope = "booking_pending_or_failed" | "booking_all";

export interface HotelHistoryEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  note?: string;
}

export interface HotelItem {
  id: string;
  name: string;
  stars: 3 | 4 | 5;
  location: string;
  province: string;
  address: string;
  source: HotelSource;
  /** Giá tham khảo/đêm (VND). `null` nếu chưa có dữ liệu (không dùng 0đ). */
  referencePriceVND: number | null;
  priceUpdatedAt: string | null;
  visibilityStatus: HotelVisibilityStatus;
  syncStatus: HotelSyncStatus;
  lastSyncedAt: string | null;
  lastSyncError?: string;
  description: string;
  imageUrl?: string;
  imageCredit?: ImageCredit;
  history: HotelHistoryEntry[];
}

export interface HotelQuotaSnapshot {
  monthLabel: string;
  usedRequests: number;
  totalRequests: number;
  resetDateLabel: string;
  lastBatchSyncAt: string;
  lastBatchOutcome: CacheSyncOutcome;
  lastBatchSummary: string;
}

export interface SyncCacheResult {
  outcome: CacheSyncOutcome;
  executedRequests: number;
  succeededHotels: number;
  failedHotels: number;
  quota: HotelQuotaSnapshot;
  message: string;
}

export type HotelsScenario = "normal" | "empty" | "error";
