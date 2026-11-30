import * as React from "react";
import {
  Buildings,
  Star,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/component/ui/dialog";
import { Label } from "@/component/ui/label";
import { Textarea } from "@/component/ui/textarea";
import {
  HOTEL_SOURCE_LABELS,
  HOTEL_SYNC_LABELS,
  HOTEL_VISIBILITY_LABELS,
} from "@/mocks/hotels";
import type { HotelItem, HotelVisibilityStatus } from "@/types/hotels";
import { formatNumber } from "@/utils/format";

interface HotelDetailDrawerProps {
  hotel: HotelItem | null;
  onClose: () => void;
  onToggleVisibility: (
    hotelId: string,
    nextStatus: HotelVisibilityStatus,
    reason: string
  ) => Promise<void>;
  updatingId: string | null;
}

export function HotelDetailDrawer({
  hotel,
  onClose,
  onToggleVisibility,
  updatingId,
}: HotelDetailDrawerProps) {
  const closeBtnRef = React.useRef<HTMLButtonElement>(null);
  const [imgError, setImgError] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const [reasonError, setReasonError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!hotel) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => closeBtnRef.current?.focus());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !confirmOpen) onClose();
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [hotel, confirmOpen, onClose]);

  if (!hotel) return null;

  const isUpdating = updatingId === hotel.id;
  const nextVisibility: HotelVisibilityStatus =
    hotel.visibilityStatus === "active" ? "hidden" : "active";
  const nextVisibilityLabel = HOTEL_VISIBILITY_LABELS[nextVisibility];

  const handleConfirmToggle = async (e: React.FormEvent) => {
    e.preventDefault();
    setReasonError(null);
    if (!reason.trim()) {
      setReasonError("Vui lòng nhập lý do thay đổi trạng thái hiển thị.");
      return;
    }
    try {
      await onToggleVisibility(hotel.id, nextVisibility, reason.trim());
      setConfirmOpen(false);
      setReason("");
    } catch (err) {
      setReasonError(
        err instanceof Error ? err.message : "Không thể cập nhật trạng thái."
      );
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50"
        role="dialog"
        aria-modal="true"
        aria-label={`Chi tiết khách sạn ${hotel.name}`}
      >
        <div
          className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
          onClick={onClose}
          aria-hidden="true"
        />

        <aside className="fixed inset-y-0 right-0 z-50 flex h-dvh w-full flex-col border-l border-border bg-card text-card-foreground shadow-2xl sm:w-[500px] sm:max-w-full">
          {/* Header */}
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div className="min-w-0 space-y-1.5">
              <h2 className="truncate text-lg font-semibold text-foreground">
                {hotel.name}
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="inline-flex items-center gap-0.5 text-warning"
                  aria-label={`${hotel.stars} sao`}
                >
                  {Array.from({ length: hotel.stars }).map((_, i) => (
                    <Star key={i} size={13} weight="fill" aria-hidden="true" />
                  ))}
                </span>
                <Badge
                  variant={
                    hotel.visibilityStatus === "active" ? "success" : "secondary"
                  }
                >
                  • {HOTEL_VISIBILITY_LABELS[hotel.visibilityStatus]}
                </Badge>
                <Badge
                  variant={
                    hotel.syncStatus === "failed"
                      ? "destructive"
                      : hotel.syncStatus === "succeeded"
                      ? "outline"
                      : "warning"
                  }
                >
                  Đồng bộ: {HOTEL_SYNC_LABELS[hotel.syncStatus]}
                </Badge>
              </div>
            </div>

            <Button
              ref={closeBtnRef}
              type="button"
              variant="ghost"
              size="icon"
              className="h-10 w-10 shrink-0"
              aria-label="Đóng chi tiết khách sạn"
              onClick={onClose}
            >
              <X size={19} aria-hidden="true" />
            </Button>
          </div>

          {/* Scrollable Body */}
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            {hotel.imageUrl && !imgError ? (
              <img
                src={hotel.imageUrl}
                alt={hotel.name}
                onError={() => setImgError(true)}
                className="h-44 w-full rounded-xl border border-border object-cover"
              />
            ) : (
              <div className="flex h-36 w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-muted/30 text-xs text-muted-foreground">
                <Buildings size={24} aria-hidden="true" />
                <span>Chưa có ảnh khách sạn</span>
              </div>
            )}

            {hotel.syncStatus === "failed" && hotel.lastSyncError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-xs text-destructive"
              >
                <WarningCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{hotel.lastSyncError}</span>
              </div>
            ) : null}

            <div className="space-y-3 rounded-xl border border-border p-4 text-sm">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Mô tả</p>
                <p className="mt-1 text-foreground">{hotel.description}</p>
              </div>

              <div className="grid gap-3 border-t border-border pt-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Vị trí</p>
                  <p className="mt-0.5 font-medium text-foreground">{hotel.location}</p>
                  <p className="text-xs text-muted-foreground">{hotel.address}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Nguồn dữ liệu
                  </p>
                  <p className="mt-0.5 font-medium text-foreground">
                    {HOTEL_SOURCE_LABELS[hotel.source]}
                  </p>
                </div>
              </div>

              <div className="border-t border-border pt-3">
                <p className="text-xs font-medium text-muted-foreground">
                  Giá tham khảo/đêm
                </p>
                <p className="mt-0.5 text-base font-semibold text-foreground tabular-nums">
                  {hotel.referencePriceVND !== null
                    ? `${formatNumber(hotel.referencePriceVND)} đ`
                    : "Chưa có dữ liệu"}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                  {hotel.priceUpdatedAt
                    ? `Cập nhật giá lúc ${hotel.priceUpdatedAt}`
                    : "Chưa có thời điểm cập nhật giá."}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Giá tham khảo cache — không ngụ ý bao gồm thuế/phí, còn phòng hay khả năng đặt trực tiếp.
                </p>
              </div>
            </div>

            {/* Sync & Change History */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-foreground">
                Lịch sử đồng bộ &amp; thao tác ({hotel.history.length})
              </h3>
              <ul className="space-y-2.5 border-l-2 border-border pl-3.5">
                {hotel.history.map((entry) => (
                  <li key={entry.id} className="space-y-0.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {entry.action}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {entry.at} · {entry.actor}
                      </span>
                    </div>
                    {entry.note ? (
                      <p className="text-muted-foreground">{entry.note}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border px-5 py-3.5">
            <span className="text-xs text-muted-foreground">
              Dữ liệu mẫu · Thao tác chỉ minh họa
            </span>
            <Button
              type="button"
              variant={hotel.visibilityStatus === "active" ? "outline" : "default"}
              disabled={isUpdating}
              onClick={() => {
                setReason("");
                setReasonError(null);
                setConfirmOpen(true);
              }}
            >
              {hotel.visibilityStatus === "active"
                ? "Chuyển sang Tạm ẩn"
                : "Kích hoạt Hoạt động"}
            </Button>
          </div>
        </aside>
      </div>

      <Dialog
        open={confirmOpen}
        onOpenChange={(open) => !isUpdating && setConfirmOpen(open)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader className="pr-8">
            <DialogTitle>
              Xác nhận chuyển sang {nextVisibilityLabel}?
            </DialogTitle>
            <DialogDescription>
              Khách sạn <strong>{hotel.name}</strong> sẽ chuyển trạng thái hiển thị sang{" "}
              <strong>{nextVisibilityLabel}</strong> (không xóa dữ liệu).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmToggle} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="hotel-visibility-reason">
                Lý do thay đổi <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="hotel-visibility-reason"
                rows={3}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (reasonError) setReasonError(null);
                }}
                placeholder="VD: Tạm ẩn để kiểm tra thông tin đối tác..."
              />
            </div>

            {reasonError ? (
              <p role="alert" className="text-xs text-destructive">
                {reasonError}
              </p>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isUpdating}
                onClick={() => setConfirmOpen(false)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={isUpdating}>
                {isUpdating ? "Đang lưu..." : `Xác nhận ${nextVisibilityLabel}`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
