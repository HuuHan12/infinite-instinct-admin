import * as React from "react";
import { Info, WarningCircle } from "@phosphor-icons/react";
import { Button } from "@/component/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/component/ui/dialog";
import { cn } from "@/lib/utils";
import { hotelsService } from "@/services/hotelsService";
import type {
  CacheSyncOutcome,
  CacheSyncScope,
  HotelQuotaSnapshot,
} from "@/types/hotels";

interface SyncCacheModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quota: HotelQuotaSnapshot;
  isSyncing: boolean;
  onConfirmSync: (
    scope: CacheSyncScope,
    simulateOutcome?: CacheSyncOutcome
  ) => Promise<void>;
}

export function SyncCacheModal({
  open,
  onOpenChange,
  quota,
  isSyncing,
  onConfirmSync,
}: SyncCacheModalProps) {
  const [scope, setScope] = React.useState<CacheSyncScope>(
    "booking_pending_or_failed"
  );

  const pendingOrFailedPlan = hotelsService.estimateSyncPlan(
    "booking_pending_or_failed"
  );
  const allBookingPlan = hotelsService.estimateSyncPlan("booking_all");
  const activePlan =
    scope === "booking_pending_or_failed"
      ? pendingOrFailedPlan
      : allBookingPlan;

  const remainingQuota = Math.max(0, quota.totalRequests - quota.usedRequests);
  const isQuotaExhausted = remainingQuota <= 0;
  const hasNoTargets = activePlan.targetHotelsCount === 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isSyncing) onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-[520px] gap-4 p-5 sm:p-6">
        <DialogHeader className="pr-8">
          <DialogTitle>Đồng bộ cache Booking/RapidAPI (mô phỏng)?</DialogTitle>
          <DialogDescription>
            Chọn phạm vi cập nhật giá tham khảo từ nguồn Booking/RapidAPI mô phỏng.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div role="radiogroup" aria-label="Phạm vi đồng bộ cache" className="space-y-2.5">
            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                scope === "booking_pending_or_failed"
                  ? "border-primary bg-primary/[0.03] ring-1 ring-primary/30"
                  : "border-border bg-card hover:bg-muted/30"
              )}
            >
              <input
                type="radio"
                name="hotel-sync-scope"
                value="booking_pending_or_failed"
                checked={scope === "booking_pending_or_failed"}
                disabled={isSyncing}
                onChange={() => setScope("booking_pending_or_failed")}
                className="mt-1 h-4 w-4 accent-primary"
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-sm font-semibold text-foreground tabular-nums">
                  Chỉ khách sạn lỗi hoặc chưa đồng bộ ({pendingOrFailedPlan.targetHotelsCount} khách sạn)
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Dự kiến {pendingOrFailedPlan.estimatedRequests} request theo{" "}
                  {pendingOrFailedPlan.distinctProvincesCount} cụm tỉnh/thành
                </p>
              </div>
            </label>

            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                scope === "booking_all"
                  ? "border-primary bg-primary/[0.03] ring-1 ring-primary/30"
                  : "border-border bg-card hover:bg-muted/30"
              )}
            >
              <input
                type="radio"
                name="hotel-sync-scope"
                value="booking_all"
                checked={scope === "booking_all"}
                disabled={isSyncing}
                onChange={() => setScope("booking_all")}
                className="mt-1 h-4 w-4 accent-primary"
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-sm font-semibold text-foreground tabular-nums">
                  Toàn bộ khách sạn Booking/RapidAPI ({allBookingPlan.targetHotelsCount} khách sạn)
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Dự kiến {allBookingPlan.estimatedRequests} request theo{" "}
                  {allBookingPlan.distinctProvincesCount} cụm tỉnh/thành
                </p>
              </div>
            </label>
          </div>

          {/* Rules & Quota Notice */}
          <div className="space-y-1.5 rounded-xl bg-primary/5 px-3.5 py-3 text-xs leading-relaxed text-primary">
            <div className="flex items-start gap-2">
              <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div className="space-y-1">
                <p>
                  Hạn mức còn lại: <strong className="tabular-nums">{remainingQuota}/{quota.totalRequests} request</strong> (reset ngày {quota.resetDateLabel}). Kể cả request lỗi vẫn tính vào hạn mức đã chạy.
                </p>
                <p>
                  {activePlan.manualExcludedCount} khách sạn nguồn <strong>Nhập thủ công</strong> sẽ không bị ghi đè; khách sạn đang <strong>Tạm ẩn</strong> vẫn giữ nguyên trạng thái.
                </p>
              </div>
            </div>
          </div>

          {isQuotaExhausted ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
            >
              <WarningCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Đã hết hạn mức tháng ({quota.usedRequests}/{quota.totalRequests} request). Không thể bắt đầu đồng bộ mới.
              </span>
            </div>
          ) : null}

          <p className="text-xs text-muted-foreground">
            Dữ liệu mẫu · Thao tác chỉ minh họa (không gọi Booking/RapidAPI thật)
          </p>
        </div>

        <DialogFooter className="pt-1">
          <Button
            type="button"
            variant="outline"
            disabled={isSyncing}
            onClick={() => onOpenChange(false)}
          >
            Hủy
          </Button>
          <Button
            type="button"
            disabled={isSyncing || isQuotaExhausted || hasNoTargets}
            onClick={() => void onConfirmSync(scope)}
          >
            {isSyncing
              ? "Đang đồng bộ..."
              : `Bắt đầu đồng bộ (${activePlan.estimatedRequests} request)`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
