import * as React from "react";
import {
  CheckCircle,
  CircleNotch,
  Info,
  WarningCircle,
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
import { cn } from "@/lib/utils";
import type {
  IndexStatusSnapshot,
  PendingIndexChange,
  ReindexJobState,
  ReindexMode,
} from "@/types/aiIndex";

interface ReindexModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  indexStatus: IndexStatusSnapshot;
  activeJob: ReindexJobState | null;
  onStartReindex: (mode: ReindexMode) => void;
  onDismissFinishedJob: () => void;
}

function getChangeBadgeVariant(changeType: PendingIndexChange["changeType"]) {
  if (changeType === "Thêm mới") return "success" as const;
  if (changeType === "Ngừng hiển thị") return "secondary" as const;
  return "default" as const;
}

export function ReindexModal({
  open,
  onOpenChange,
  indexStatus,
  activeJob,
  onStartReindex,
  onDismissFinishedJob,
}: ReindexModalProps) {
  const pendingChanges = indexStatus.pendingChanges;
  const pendingCount = pendingChanges.length;
  const totalEligibleCount =
    indexStatus.indexedPlacesCount + indexStatus.indexedHotelsCount;

  const [selectedMode, setSelectedMode] = React.useState<ReindexMode>("pending");
  const [showAllChanges, setShowAllChanges] = React.useState(false);

  const effectiveMode: ReindexMode =
    pendingCount === 0 && selectedMode === "pending" ? "full" : selectedMode;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setShowAllChanges(false);
      if (activeJob && activeJob.status !== "running") {
        onDismissFinishedJob();
      }
    }
    onOpenChange(nextOpen);
  };

  const visibleChanges = showAllChanges
    ? pendingChanges
    : pendingChanges.slice(0, 3);
  const hiddenCount = Math.max(0, pendingCount - 3);

  const isRunning = activeJob?.status === "running";
  const isSucceeded = activeJob?.status === "succeeded";
  const isFailed = activeJob?.status === "failed";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[520px] gap-4 p-5 sm:p-6">
        <DialogHeader className="pr-8">
          <DialogTitle className="text-lg font-semibold text-foreground">
            Cập nhật lại chỉ mục?
          </DialogTitle>
          <DialogDescription className="sr-only">
            Chọn chế độ cập nhật chỉ mục tìm kiếm mô phỏng và xem danh sách thay đổi đang chờ.
          </DialogDescription>
        </DialogHeader>

        {isRunning && activeJob ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-primary/25 bg-primary/5 p-4">
              <CircleNotch
                size={20}
                className="mt-0.5 shrink-0 animate-spin text-primary"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Đang cập nhật chỉ mục mô phỏng...
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {activeJob.mode === "pending"
                    ? `Đang xử lý ${activeJob.snapshotCount.toLocaleString("vi-VN")} thay đổi đang chờ`
                    : `Đang lập lại toàn bộ ${activeJob.targetTotalCount.toLocaleString("vi-VN")} bản ghi`}{" "}
                  · Mã job: <span className="font-mono">{activeJob.jobId}</span>
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-primary/5 px-3.5 py-3 text-xs leading-relaxed text-primary">
              <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p>
                Tìm kiếm vẫn hoạt động bình thường trong lúc cập nhật (mô phỏng kịch bản demo).
                Nếu đóng hộp thoại, tiến trình vẫn tiếp tục và không tạo job trùng lặp khi mở lại.
              </p>
            </div>

            <p className="text-xs text-muted-foreground">
              Dữ liệu mẫu · Thao tác chỉ minh họa
            </p>

            <DialogFooter className="pt-1">
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                Đóng
              </Button>
            </DialogFooter>
          </div>
        ) : isSucceeded && activeJob ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-success/30 bg-success/5 p-4">
              <CheckCircle
                size={20}
                weight="fill"
                className="mt-0.5 shrink-0 text-success"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Cập nhật chỉ mục mô phỏng thành công
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {activeJob.mode === "pending"
                    ? `Đã xử lý ${activeJob.snapshotCount.toLocaleString("vi-VN")} thay đổi chờ cập nhật.`
                    : `Đã lập lại toàn bộ ${activeJob.targetTotalCount.toLocaleString("vi-VN")} bản ghi đủ điều kiện.`}{" "}
                  Hoàn tất lúc {activeJob.finishedAt}.
                </p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              Dữ liệu mẫu · Thao tác chỉ minh họa
            </p>

            <DialogFooter className="pt-1">
              <Button type="button" onClick={() => handleOpenChange(false)}>
                Đóng
              </Button>
            </DialogFooter>
          </div>
        ) : isFailed && activeJob ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
              <WarningCircle
                size={20}
                weight="fill"
                className="mt-0.5 shrink-0 text-destructive"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Cập nhật chỉ mục mô phỏng thất bại
                </p>
                <p className="text-xs text-destructive">
                  {activeJob.error ??
                    "Đã xảy ra lỗi khi đồng bộ chỉ mục mô phỏng. Các thay đổi chưa xử lý vẫn được giữ nguyên."}
                </p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              Dữ liệu mẫu · Thao tác chỉ minh họa
            </p>

            <DialogFooter className="pt-1">
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                Đóng
              </Button>
              <Button type="button" onClick={() => onStartReindex(activeJob.mode)}>
                Thử lại
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-3.5">
            <div role="radiogroup" aria-label="Chế độ cập nhật chỉ mục" className="space-y-2.5">
              {/* Option 1: Pending changes only */}
              <label
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-3.5 transition-colors",
                  pendingCount === 0
                    ? "cursor-not-allowed border-border bg-muted/40 opacity-65"
                    : effectiveMode === "pending"
                    ? "cursor-pointer border-primary bg-primary/[0.03] ring-1 ring-primary/30"
                    : "cursor-pointer border-border bg-card hover:bg-muted/30"
                )}
              >
                <input
                  type="radio"
                  name="reindex-mode"
                  value="pending"
                  checked={effectiveMode === "pending"}
                  disabled={pendingCount === 0}
                  onChange={() => setSelectedMode("pending")}
                  className="mt-1 h-4 w-4 accent-primary"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="text-sm font-semibold text-foreground tabular-nums">
                    Chỉ {pendingCount.toLocaleString("vi-VN")} thay đổi đang chờ
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {pendingCount === 0
                      ? "Không có thay đổi nào đang chờ. Vui lòng chọn lập lại toàn bộ nếu cần."
                      : "Ước tính minh họa khoảng 1 phút"}
                  </p>
                </div>
              </label>

              {/* Option 2: Full reindex */}
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                  effectiveMode === "full"
                    ? "border-primary bg-primary/[0.03] ring-1 ring-primary/30"
                    : "border-border bg-card hover:bg-muted/30"
                )}
              >
                <input
                  type="radio"
                  name="reindex-mode"
                  value="full"
                  checked={effectiveMode === "full"}
                  onChange={() => setSelectedMode("full")}
                  className="mt-1 h-4 w-4 accent-primary"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-sm font-semibold text-foreground tabular-nums">
                    Lập lại toàn bộ {totalEligibleCount.toLocaleString("vi-VN")} bản ghi
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Ước tính minh họa khoảng 18 phút · có thể dùng thêm hạn mức OpenAI embeddings khi tích hợp thật
                  </p>
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    Bao gồm {indexStatus.indexedPlacesCount.toLocaleString("vi-VN")} địa điểm và{" "}
                    {indexStatus.indexedHotelsCount.toLocaleString("vi-VN")} khách sạn đủ điều kiện.
                  </p>
                </div>
              </label>
            </div>

            {/* Info banner */}
            <div className="flex items-start gap-2.5 rounded-xl bg-primary/5 px-3.5 py-3 text-xs leading-relaxed text-primary">
              <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p>
                Tìm kiếm vẫn hoạt động bình thường trong lúc cập nhật (mô phỏng kịch bản demo).
                Kết quả mới áp dụng sau khi hoàn tất.
              </p>
            </div>

            {/* Preview list of pending changes */}
            {pendingCount > 0 ? (
              <div className="overflow-hidden rounded-xl border border-border">
                <ul
                  className={cn(
                    "divide-y divide-border bg-card",
                    showAllChanges && "max-h-52 overflow-y-auto"
                  )}
                >
                  {visibleChanges.map((chg) => (
                    <li
                      key={chg.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                    >
                      <span className="min-w-0 truncate font-medium text-foreground">
                        {chg.entityName}
                      </span>
                      <Badge
                        variant={getChangeBadgeVariant(chg.changeType)}
                        className="shrink-0 text-[11px]"
                      >
                        {chg.changeSummary ?? chg.changeType}
                      </Badge>
                    </li>
                  ))}
                </ul>

                {hiddenCount > 0 && (
                  <div className="flex items-center justify-between gap-2 border-t border-border bg-muted/20 px-3.5 py-2 text-xs text-muted-foreground">
                    <span>
                      {showAllChanges
                        ? `Đang hiển thị toàn bộ ${pendingCount} thay đổi`
                        : `và ${hiddenCount} thay đổi khác`}
                    </span>
                    <button
                      type="button"
                      className="cursor-pointer font-medium text-primary hover:underline"
                      onClick={() => setShowAllChanges((prev) => !prev)}
                    >
                      {showAllChanges
                        ? "Thu gọn"
                        : `Xem tất cả ${pendingCount} thay đổi`}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border px-3.5 py-3 text-xs text-muted-foreground">
                Không có thay đổi chờ nào trong hàng đợi mô phỏng.
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              Dữ liệu mẫu · Thao tác chỉ minh họa
            </p>

            <DialogFooter className="pt-1">
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                Hủy
              </Button>
              <Button type="button" onClick={() => onStartReindex(effectiveMode)}>
                Bắt đầu cập nhật
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
