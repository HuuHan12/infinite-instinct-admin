import { CatalogPhoto } from "@/component/shared/CatalogPhoto";
import * as React from "react";
import { PencilSimple, WarningCircle, X } from "@phosphor-icons/react";
import { ConfirmDialog } from "@/component/shared/ConfirmDialog";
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
import { Skeleton } from "@/component/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/component/ui/tabs";
import { getPlaceCheckInfo, PLACE_STATUS_TRANSITIONS } from "@/mocks/places";
import { PlaceHistoryTab } from "@/routes/places/components/PlaceHistoryTab";
import { PlaceImagesTab } from "@/routes/places/components/PlaceImagesTab";
import { PlaceInfoTab } from "@/routes/places/components/PlaceInfoTab";
import { PlaceStatusBadge } from "@/routes/places/components/PlaceStatusBadge";
import { PlaceThumbnail } from "@/routes/places/components/PlaceThumbnail";
import type {
  PlaceItem,
  PlaceStatus,
  UpdatePlaceDetailsInput,
} from "@/types/places";

interface PlaceDetailDrawerProps {
  place: PlaceItem | null;
  canEdit?: boolean;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onClose: () => void;
  onUpdateDetails: (placeId: string, input: UpdatePlaceDetailsInput) => Promise<void>;
  onChangeStatus: (
    placeId: string,
    nextStatus: PlaceStatus,
    reason?: string
  ) => Promise<void>;
  onMarkChecked: (placeId: string) => Promise<void>;
  updatingId: string | null;
}

const EDIT_FORM_ID = "place-detail-edit-form";

export function PlaceDetailDrawer({
  canEdit = true,
  place,
  loading = false,
  error = null,
  onRetry,
  onClose,
  onUpdateDetails,
  onChangeStatus,
  onMarkChecked,
  updatingId,
}: PlaceDetailDrawerProps) {
  const [activeTab, setActiveTab] = React.useState<"info" | "images" | "history">("info");
  const [isEditing, setIsEditing] = React.useState(false);
  const [isDirty, setIsDirty] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [confirmDiscardOpen, setConfirmDiscardOpen] = React.useState(false);
  const [pendingActionAfterDiscard, setPendingActionAfterDiscard] = React.useState<
    "close" | "cancelEdit" | null
  >(null);
  const [confirmCheckOpen, setConfirmCheckOpen] = React.useState(false);
  const [hideReasonOpen, setHideReasonOpen] = React.useState(false);
  const [hideReason, setHideReason] = React.useState("");
  const [hideReasonError, setHideReasonError] = React.useState<string | null>(null);

  const drawerRef = React.useRef<HTMLElement>(null);
  const closeBtnRef = React.useRef<HTMLButtonElement>(null);

  const requestClose = React.useCallback(() => {
    if (isEditing && isDirty) {
      setPendingActionAfterDiscard("close");
      setConfirmDiscardOpen(true);
      return;
    }
    setIsEditing(false);
    onClose();
  }, [isEditing, isDirty, onClose]);

  const requestCancelEdit = () => {
    if (isDirty) {
      setPendingActionAfterDiscard("cancelEdit");
      setConfirmDiscardOpen(true);
      return;
    }
    setIsEditing(false);
  };

  // Focus trap, Escape key & body scroll lock
  React.useEffect(() => {
    if (!place && !loading && !error) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || document.querySelector('[role="dialog"][data-state="open"]')) return;
      if (e.key === "Escape") {
        if (confirmDiscardOpen || confirmCheckOpen || hideReasonOpen) return;
        e.preventDefault();
        requestClose();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    place,
    loading,
    error,
    confirmDiscardOpen,
    confirmCheckOpen,
    hideReasonOpen,
    requestClose,
  ]);

  if (!place && !loading && !error) return null;

  const checkInfo = place ? getPlaceCheckInfo(place.lastCheckedAt) : null;
  const transitions = place ? PLACE_STATUS_TRANSITIONS[place.status] : [];
  const primaryTransition = transitions[0];
  const isBusy = saving || (place ? updatingId === place.id : false);

  const handleSaveDetails = async (input: UpdatePlaceDetailsInput) => {
    if (!place || saving) return;
    setSaving(true);
    try {
      await onUpdateDetails(place.id, input);
      setIsEditing(false);
      setIsDirty(false);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmHide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!place) return;
    if (hideReason.trim().length < 3) {
      setHideReasonError("Vui lòng nhập lý do ngừng hiển thị (tối thiểu 3 ký tự).");
      return;
    }
    setHideReasonError(null);
    await onChangeStatus(place.id, "hidden", hideReason.trim());
    setHideReason("");
    setHideReasonOpen(false);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50"
        role="dialog"
        aria-modal="true"
        aria-label={place ? `Chi tiết địa điểm ${place.name}` : "Chi tiết địa điểm"}
      >
        <div
          className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
          onClick={requestClose}
          aria-hidden="true"
        />

        <aside
          ref={drawerRef}
          className="fixed inset-y-0 right-0 z-50 flex h-dvh w-full flex-col border-l border-border bg-card text-card-foreground shadow-2xl sm:w-[600px] sm:max-w-full"
        >
          {/* Fixed Header */}
          <div className="shrink-0 border-b border-border px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                {place ? (
                  <PlaceThumbnail src={place.imageUrl} alt={place.name} />
                ) : (
                  <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
                )}
                <div className="min-w-0 space-y-1">
                  <h2 className="break-words text-[17px] font-semibold leading-snug text-foreground sm:text-lg">
                    {place ? place.name : "Đang tải chi tiết..."}
                  </h2>
                  {place ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <PlaceStatusBadge status={place.status} />
                      {checkInfo?.isOverdue90 && checkInfo.daysSince !== null ? (
                        <Badge variant="warning" className="gap-1">
                          <WarningCircle size={12} weight="fill" aria-hidden="true" />
                          <span>Quá {checkInfo.daysSince} ngày</span>
                        </Badge>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>

              <Button
                ref={closeBtnRef}
                type="button"
                variant="ghost"
                size="icon"
                className="h-10 w-10 shrink-0"
                aria-label="Đóng chi tiết địa điểm"
                onClick={requestClose}
              >
                <X size={19} aria-hidden="true" />
              </Button>
            </div>

            <p className="mt-2 text-xs text-muted-foreground">
              Dữ liệu mẫu — thao tác chỉ minh họa, chỉ lưu trong phiên (không giữ sau khi tải lại).
            </p>
          </div>

          {/* Body: Loading / Error / 3 Tabs */}
          {loading ? (
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5" aria-busy="true">
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-40 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
            </div>
          ) : error ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
              <WarningCircle size={28} weight="fill" className="text-destructive" />
              <p className="text-sm font-semibold text-foreground">
                Không thể tải chi tiết địa điểm
              </p>
              <p className="text-sm text-muted-foreground">{error}</p>
              {onRetry ? (
                <Button type="button" size="sm" onClick={onRetry}>
                  Thử lại
                </Button>
              ) : null}
            </div>
          ) : place ? (
            <Tabs
              value={activeTab}
              onValueChange={(v) => {
                if (isEditing && isDirty && v !== "info") {
                  setPendingActionAfterDiscard("cancelEdit");
                  setConfirmDiscardOpen(true);
                  return;
                }
                if (isEditing && v !== "info") setIsEditing(false);
                setActiveTab(v as "info" | "images" | "history");
              }}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="shrink-0 border-b border-border px-4 pt-2 sm:px-5">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="info">Thông tin</TabsTrigger>
                  <TabsTrigger value="images" className="tabular-nums">
                    Hình ảnh ({place.images.length})
                  </TabsTrigger>
                  <TabsTrigger value="history">Lịch sử thay đổi</TabsTrigger>
                </TabsList>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
                <TabsContent value="info" className="mt-0 space-y-4">
                  <CatalogPhoto key={place.id} src={place.imageUrl} name={place.name} credit={place.imageCredit} />
                  <PlaceInfoTab
                    place={place}
                    isEditing={isEditing}
                    formId={EDIT_FORM_ID}
                    onDirtyChange={setIsDirty}
                    onSubmitEdit={handleSaveDetails}
                  />
                </TabsContent>

                <TabsContent value="images" className="mt-0">
                  <PlaceImagesTab placeName={place.name} images={place.images} />
                </TabsContent>

                <TabsContent value="history" className="mt-0">
                  <PlaceHistoryTab place={place} />
                </TabsContent>
              </div>

              {/* Fixed Footer */}
              <div className="shrink-0 border-t border-border bg-card px-4 py-3 sm:px-5">
                {isEditing ? (
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={requestCancelEdit}
                      disabled={saving || !canEdit}
                      className="min-h-10"
                    >
                      Hủy
                    </Button>
                    <Button
                      type="submit"
                      form={EDIT_FORM_ID}
                      disabled={saving || !canEdit}
                      className="min-h-10"
                    >
                      {saving ? "Đang lưu..." : "Lưu thay đổi"}
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy || !canEdit}
                        onClick={() => {
                          setActiveTab("info");
                          setIsEditing(true);
                        }}
                        className="min-h-10"
                      >
                        <PencilSimple size={15} aria-hidden="true" />
                        <span>Sửa thông tin</span>
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy || !canEdit}
                        onClick={() => setConfirmCheckOpen(true)}
                        className="min-h-10"
                      >
                        Đánh dấu đã kiểm tra
                      </Button>
                    </div>

                    {primaryTransition ? (
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          primaryTransition.next === "hidden"
                            ? "destructive"
                            : primaryTransition.next === "published"
                            ? "default"
                            : "outline"
                        }
                        disabled={isBusy || !canEdit}
                        onClick={() => {
                          if (primaryTransition.next === "hidden") {
                            setHideReasonOpen(true);
                          } else {
                            onChangeStatus(place.id, primaryTransition.next);
                          }
                        }}
                        className="min-h-10"
                      >
                        {primaryTransition.label}
                      </Button>
                    ) : null}
                  </div>
                )}
              </div>
            </Tabs>
          ) : null}
        </aside>
      </div>

      {/* Confirm Discard Unsaved Changes */}
      <ConfirmDialog
        open={confirmDiscardOpen}
        onOpenChange={setConfirmDiscardOpen}
        title="Bỏ thay đổi chưa lưu?"
        description="Các chỉnh sửa trên biểu mẫu chưa được lưu. Bạn có chắc muốn bỏ các thay đổi này?"
        confirmLabel="Bỏ thay đổi"
        cancelLabel="Tiếp tục sửa"
        destructive
        onConfirm={() => {
          setConfirmDiscardOpen(false);
          setIsEditing(false);
          setIsDirty(false);
          if (pendingActionAfterDiscard === "close") {
            onClose();
          }
          setPendingActionAfterDiscard(null);
        }}
      />

      {/* Confirm Mark Checked */}
      <ConfirmDialog
        open={confirmCheckOpen}
        onOpenChange={setConfirmCheckOpen}
        title="Xác nhận đã kiểm tra địa điểm?"
        description={`Hệ thống sẽ cập nhật ngày kiểm tra gần nhất của "${place?.name ?? ""}" về 30/11/2026 và ghi nhận vào lịch sử.`}
        confirmLabel="Xác nhận đã kiểm tra"
        isLoading={isBusy}
        onConfirm={async () => {
          if (!place) return;
          await onMarkChecked(place.id);
          setConfirmCheckOpen(false);
        }}
      />

      {/* Hide Place with Reason Dialog */}
      <Dialog
        open={hideReasonOpen}
        onOpenChange={(open) => {
          setHideReasonOpen(open);
          if (!open) {
            setHideReason("");
            setHideReasonError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ngừng hiển thị địa điểm</DialogTitle>
            <DialogDescription>
              Địa điểm <strong>{place?.name}</strong> sẽ chuyển sang trạng thái Ngừng hiển thị
              (không xóa dữ liệu). Vui lòng nhập lý do.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmHide} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="hide-place-reason">
                Lý do ngừng hiển thị <span className="text-destructive">*</span>
              </Label>
              <textarea
                id="hide-place-reason"
                rows={3}
                value={hideReason}
                onChange={(e) => {
                  setHideReason(e.target.value);
                  if (hideReasonError) setHideReasonError(null);
                }}
                placeholder="Ví dụ: Đang bảo trì, thông tin cần xác minh lại..."
                className="flex w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              {hideReasonError ? (
                <p role="alert" className="text-xs text-destructive">
                  {hideReasonError}
                </p>
              ) : null}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setHideReasonOpen(false)}
                disabled={isBusy || !canEdit}
              >
                Hủy
              </Button>
              <Button type="submit" variant="destructive" disabled={isBusy || !canEdit}>
                {isBusy ? "Đang xử lý..." : "Xác nhận ngừng hiển thị"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
