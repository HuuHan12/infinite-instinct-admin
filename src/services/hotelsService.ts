import { INITIAL_HOTEL_QUOTA, INITIAL_HOTELS } from "@/mocks/hotels";
import type {
  CacheSyncOutcome,
  CacheSyncScope,
  HotelItem,
  HotelQuotaSnapshot,
  HotelsScenario,
  HotelVisibilityStatus,
  SyncCacheResult,
} from "@/types/hotels";

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));

let hotelsStore: HotelItem[] = INITIAL_HOTELS.map((h) => ({
  ...h,
  history: h.history.map((e) => ({ ...e })),
}));

let quotaStore: HotelQuotaSnapshot = { ...INITIAL_HOTEL_QUOTA };
let syncInFlight = false;
let bookingSyncPaused = false;

function cloneHotel(h: HotelItem): HotelItem {
  return {
    ...h,
    history: h.history.map((e) => ({ ...e })),
  };
}

function formatCurrentShortTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return `30/11 ${hh}:${min}`;
}

function formatCurrentFullTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return `30/11/2026 ${hh}:${min}`;
}

export interface SyncPlanEstimate {
  scope: CacheSyncScope;
  targetHotelsCount: number;
  distinctProvincesCount: number;
  estimatedRequests: number;
  manualExcludedCount: number;
}

export const hotelsService = {
  async getHotels(scenario: HotelsScenario = "normal"): Promise<HotelItem[]> {
    await delay(170);

    if (scenario === "error") {
      throw new Error(
        "Không thể tải danh sách khách sạn (lỗi mô phỏng). Vui lòng thử lại."
      );
    }

    if (scenario === "empty") {
      return [];
    }

    return hotelsStore.map(cloneHotel);
  },

  getQuotaSnapshot(): HotelQuotaSnapshot {
    return { ...quotaStore };
  },

  isBookingSyncPaused() { return bookingSyncPaused; },
  setBookingSyncPaused(paused: boolean) {
    if (syncInFlight) throw new Error("Đợi tác vụ đồng bộ hiện tại hoàn tất trước khi thay đổi.");
    bookingSyncPaused = paused;
  },
  isSyncRunning(): boolean {
    return syncInFlight;
  },

  estimateSyncPlan(scope: CacheSyncScope): SyncPlanEstimate {
    const bookingHotels = hotelsStore.filter(
      (h) => h.source === "booking_rapidapi"
    );
    const manualExcludedCount = hotelsStore.filter(
      (h) => h.source === "manual"
    ).length;

    const targetHotels =
      scope === "booking_pending_or_failed"
        ? bookingHotels.filter(
            (h) => h.syncStatus === "failed" || h.syncStatus === "never"
          )
        : bookingHotels;

    const distinctProvinces = new Set(targetHotels.map((h) => h.province));
    // Request count is modeled by destination batch (1 request per province batch), not 1 hotel = 1 request
    const estimatedRequests = distinctProvinces.size;

    return {
      scope,
      targetHotelsCount: targetHotels.length,
      distinctProvincesCount: distinctProvinces.size,
      estimatedRequests,
      manualExcludedCount,
    };
  },

  async toggleHotelVisibility(
    hotelId: string,
    nextStatus: HotelVisibilityStatus,
    reason: string
  ): Promise<HotelItem> {
    await delay(160);
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      throw new Error("Vui lòng nhập lý do khi thay đổi trạng thái hiển thị.");
    }

    const existing = hotelsStore.find((h) => h.id === hotelId);
    if (!existing) {
      throw new Error("Không tìm thấy khách sạn.");
    }

    const label = nextStatus === "active" ? "Hoạt động" : "Tạm ẩn";
    const updated: HotelItem = {
      ...cloneHotel(existing),
      visibilityStatus: nextStatus,
      history: [
        {
          id: `hhist-${Date.now()}`,
          at: formatCurrentFullTime(),
          actor: "Minh Anh",
          action: `Chuyển trạng thái hiển thị sang ${label}`,
          note: trimmedReason,
        },
        ...existing.history,
      ],
    };

    hotelsStore = hotelsStore.map((h) => (h.id === hotelId ? updated : h));
    return cloneHotel(updated);
  },

  async syncBookingCache(params: {
    scope: CacheSyncScope;
    simulateOutcome?: CacheSyncOutcome;
  }): Promise<SyncCacheResult> {
    if (bookingSyncPaused) throw new Error("Đồng bộ Booking/RapidAPI đang tạm dừng trong demo. Mở Tích hợp & Trạng thái để tiếp tục.");
    if (syncInFlight) {
      throw new Error("Đang có tác vụ đồng bộ cache chạy. Vui lòng chờ hoàn tất.");
    }

    const remaining = Math.max(
      0,
      quotaStore.totalRequests - quotaStore.usedRequests
    );
    if (remaining <= 0) {
      throw new Error(
        `Đã hết hạn mức Booking/RapidAPI (${quotaStore.usedRequests}/${quotaStore.totalRequests} request). Vui lòng chờ đến ${quotaStore.resetDateLabel}.`
      );
    }

    const plan = this.estimateSyncPlan(params.scope);
    if (plan.targetHotelsCount === 0 || plan.estimatedRequests === 0) {
      throw new Error("Không có khách sạn nguồn Booking/RapidAPI nào cần đồng bộ trong phạm vi này.");
    }

    syncInFlight = true;
    try {
      await delay(320);

      const outcome: CacheSyncOutcome = params.simulateOutcome ?? "succeeded";
      const executedRequests = Math.min(remaining, plan.estimatedRequests);
      const shortTime = formatCurrentShortTime();
      const fullTime = formatCurrentFullTime();

      const targetIds = new Set(
        hotelsStore
          .filter((h) => {
            if (h.source !== "booking_rapidapi") return false;
            if (params.scope === "booking_pending_or_failed") {
              return h.syncStatus === "failed" || h.syncStatus === "never";
            }
            return true;
          })
          .map((h) => h.id)
      );

      let succeededHotels = 0;
      let failedHotels = 0;
      const targetIdArray = Array.from(targetIds);
      const failIndexThreshold =
        outcome === "partial"
          ? Math.max(1, targetIdArray.length - 1)
          : outcome === "failed"
          ? 0
          : targetIdArray.length;

      hotelsStore = hotelsStore.map((hotel) => {
        // Manual hotels are NEVER overwritten by Booking sync
        if (hotel.source === "manual" || !targetIds.has(hotel.id)) {
          return hotel;
        }

        const idx = targetIdArray.indexOf(hotel.id);
        const shouldFail = idx >= failIndexThreshold;

        if (shouldFail) {
          failedHotels += 1;
          const prevTime = hotel.priceUpdatedAt ?? "chưa có";
          // Preserve old cached referencePriceVND and priceUpdatedAt on failure
          return {
            ...cloneHotel(hotel),
            syncStatus: "failed",
            lastSyncError: `Đồng bộ mô phỏng thất bại lúc ${fullTime}. Đang giữ dữ liệu cache cũ (${prevTime}).`,
            history: [
              {
                id: `hhist-${Date.now()}-${hotel.id}`,
                at: fullTime,
                actor: "Hệ thống (mô phỏng)",
                action: "Đồng bộ cache thất bại — giữ dữ liệu cache cũ",
                note: `Dữ liệu cache giữ từ ${prevTime}`,
              },
              ...hotel.history,
            ],
          };
        }

        succeededHotels += 1;
        const nextPrice =
          hotel.referencePriceVND === null ? 4850000 : hotel.referencePriceVND;
        // IMPORTANT: Do NOT auto-reopen hidden hotels on sync success
        return {
          ...cloneHotel(hotel),
          referencePriceVND: nextPrice,
          priceUpdatedAt: fullTime,
          syncStatus: "succeeded",
          lastSyncedAt: shortTime,
          lastSyncError: undefined,
          history: [
            {
              id: `hhist-${Date.now()}-${hotel.id}`,
              at: fullTime,
              actor: "Hệ thống (mô phỏng)",
              action: "Đồng bộ cache Booking/RapidAPI thành công",
              note:
                hotel.referencePriceVND === null
                  ? "Cập nhật giá tham khảo/đêm: 4.850.000 đ"
                  : undefined,
            },
            ...hotel.history,
          ],
        };
      });

      quotaStore = {
        ...quotaStore,
        // Count all actually executed mock requests (including failed ones)
        usedRequests: Math.min(
          quotaStore.totalRequests,
          quotaStore.usedRequests + executedRequests
        ),
        lastBatchSyncAt: fullTime,
        lastBatchOutcome: outcome,
        lastBatchSummary:
          outcome === "succeeded"
            ? `Thành công (${succeededHotels} khách sạn, ${executedRequests} request)`
            : outcome === "partial"
            ? `Một phần (${succeededHotels} thành công, ${failedHotels} lỗi)`
            : `Thất bại (${failedHotels} lỗi, giữ cache cũ)`,
      };

      const message =
        outcome === "succeeded"
          ? `Đã đồng bộ thành công ${succeededHotels} khách sạn (${executedRequests} request).`
          : outcome === "partial"
          ? `Đồng bộ một phần: ${succeededHotels} thành công, ${failedHotels} lỗi (giữ cache cũ).`
          : `Đồng bộ thất bại (${executedRequests} request đã tiêu thụ). Toàn bộ dữ liệu cache cũ được giữ nguyên.`;

      return {
        outcome,
        executedRequests,
        succeededHotels,
        failedHotels,
        quota: { ...quotaStore },
        message,
      };
    } finally {
      syncInFlight = false;
    }
  },

  setUsedQuotaForTest(usedRequests: number) {
    quotaStore = {
      ...quotaStore,
      usedRequests: Math.max(0, Math.min(quotaStore.totalRequests, usedRequests)),
    };
  },

  resetMockStore() {
    hotelsStore = INITIAL_HOTELS.map(cloneHotel);
    quotaStore = { ...INITIAL_HOTEL_QUOTA };
    syncInFlight = false;
    bookingSyncPaused = false;
  },
};
