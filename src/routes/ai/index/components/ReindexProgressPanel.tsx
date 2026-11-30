import * as React from "react";
import {
  ArrowsOutSimple,
  CheckCircle,
  Circle,
  CircleNotch,
  Minus,
  Prohibit,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { ConfirmDialog } from "@/component/shared/ConfirmDialog";
import { Button } from "@/component/ui/button";
import { cn } from "@/lib/utils";
import type { ReindexJobState, ReindexMode, ReindexStageState } from "@/types/aiIndex";

interface ReindexProgressPanelProps {
  job: ReindexJobState;
  visible: boolean;
  minimized: boolean;
  onMinimizeChange: (minimized: boolean) => void;
  onHide: () => void;
  onCancelJob: () => void;
  onRetryJob: (mode: ReindexMode) => void;
  onRerunSearch: () => void;
}

const STAGE_STATUS_TEXT: Record<ReindexStageState["status"], string> = {
  pending: "Đang chờ",
  running: "Đang chạy",
  succeeded: "Hoàn thành",
  failed: "Thất bại",
  cancelled: "Đã hủy",
};

function StageIcon({ status }: { status: ReindexStageState["status"] }) {
  if (status === "succeeded") {
    return (
      <CheckCircle
        size={17}
        weight="fill"
        className="shrink-0 text-success"
        aria-hidden="true"
      />
    );
  }
  if (status === "running") {
    return (
      <span
        className="inline-flex h-[17px] w-[17px] shrink-0 items-center justify-center"
        aria-hidden="true"
      >
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-primary ring-4 ring-primary/20" />
      </span>
    );
  }
  if (status === "failed") {
    return (
      <WarningCircle
        size={17}
        weight="fill"
        className="shrink-0 text-destructive"
        aria-hidden="true"
      />
    );
  }
  if (status === "cancelled") {
    return (
      <Prohibit
        size={17}
        weight="fill"
        className="shrink-0 text-muted-foreground"
        aria-hidden="true"
      />
    );
  }
  return (
    <Circle
      size={17}
      className="shrink-0 text-muted-foreground/50"
      aria-hidden="true"
    />
  );
}

export function ReindexProgressPanel({
  job,
  visible,
  minimized,
  onMinimizeChange,
  onHide,
  onCancelJob,
  onRetryJob,
  onRerunSearch,
}: ReindexProgressPanelProps) {
  const [cancelConfirmOpen, setCancelConfirmOpen] = React.useState(false);

  if (!visible) return null;

  const isRunning = job.status === "running";
  const isSucceeded = job.status === "succeeded";
  const isFailed = job.status === "failed";
  const isCancelled = job.status === "cancelled";

  const title = isRunning
    ? "Đang cập nhật chỉ mục"
    : isSucceeded
    ? "Cập nhật chỉ mục hoàn tất"
    : isFailed
    ? "Cập nhật chỉ mục thất bại"
    : "Đã hủy cập nhật chỉ mục";

  const etaText = isRunning
    ? job.etaSeconds !== null && job.etaSeconds > 0
      ? ` · còn khoảng ${job.etaSeconds} giây (ước tính)`
      : " · đang ước tính..."
    : "";

  if (minimized) {
    return (
      <div
        role="region"
        aria-label="Tiến trình cập nhật chỉ mục thu gọn"
        className="fixed bottom-3 right-3 z-40 flex max-w-[calc(100vw-1.5rem)] items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-card-foreground shadow-lg sm:bottom-5 sm:right-5"
      >
        {isRunning ? (
          <CircleNotch
            size={16}
            className="shrink-0 animate-spin text-primary"
            aria-hidden="true"
          />
        ) : isSucceeded ? (
          <CheckCircle
            size={16}
            weight="fill"
            className="shrink-0 text-success"
            aria-hidden="true"
          />
        ) : isFailed ? (
          <WarningCircle
            size={16}
            weight="fill"
            className="shrink-0 text-destructive"
            aria-hidden="true"
          />
        ) : (
          <Prohibit
            size={16}
            weight="fill"
            className="shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        )}

        <button
          type="button"
          className="cursor-pointer truncate text-left text-xs font-semibold text-foreground hover:text-primary"
          onClick={() => onMinimizeChange(false)}
        >
          {title} · {job.progressPercent}%
        </button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0"
          aria-label="Mở rộng bảng tiến trình"
          onClick={() => onMinimizeChange(false)}
        >
          <ArrowsOutSimple size={14} aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0"
          aria-label="Ẩn bảng tiến trình"
          onClick={onHide}
        >
          <X size={14} aria-hidden="true" />
        </Button>
      </div>
    );
  }

  return (
    <>
      <section
        role="region"
        aria-label="Bảng tiến trình cập nhật chỉ mục"
        className="fixed inset-x-3 bottom-3 z-40 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[380px]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {isRunning ? (
              <CircleNotch
                size={18}
                className="shrink-0 animate-spin text-primary"
                aria-hidden="true"
              />
            ) : isSucceeded ? (
              <CheckCircle
                size={18}
                weight="fill"
                className="shrink-0 text-success"
                aria-hidden="true"
              />
            ) : isFailed ? (
              <WarningCircle
                size={18}
                weight="fill"
                className="shrink-0 text-destructive"
                aria-hidden="true"
              />
            ) : (
              <Prohibit
                size={18}
                weight="fill"
                className="shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            )}
            <h3 className="truncate text-sm font-semibold text-foreground">{title}</h3>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              aria-label="Thu gọn bảng tiến trình"
              onClick={() => onMinimizeChange(true)}
            >
              <Minus size={15} aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              aria-label="Ẩn bảng tiến trình"
              onClick={onHide}
            >
              <X size={15} aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Progress counter & bar */}
        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground tabular-nums">
              <strong className="font-semibold text-foreground">
                {job.processedCount.toLocaleString("vi-VN")}/
                {job.targetTotalCount.toLocaleString("vi-VN")}
              </strong>{" "}
              bản ghi{etaText}
            </span>
            <span className="font-semibold text-primary tabular-nums">
              {job.progressPercent}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Tiến độ cập nhật chỉ mục"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={job.progressPercent}
            className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className={cn(
                "h-full rounded-full transition-all duration-300",
                isFailed
                  ? "bg-destructive"
                  : isCancelled
                  ? "bg-muted-foreground"
                  : isSucceeded
                  ? "bg-success"
                  : "bg-primary"
              )}
              style={{ width: `${job.progressPercent}%` }}
            />
          </div>
        </div>

        {/* 4 Stages */}
        <ul className="mt-3.5 space-y-2" aria-label="Các giai đoạn cập nhật">
          {job.stages.map((stage) => (
            <li
              key={stage.id}
              aria-current={stage.status === "running" ? "step" : undefined}
              className="flex items-start justify-between gap-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                <StageIcon status={stage.status} />
                <span
                  className={cn(
                    "truncate",
                    stage.status === "running"
                      ? "font-semibold text-foreground"
                      : stage.status === "succeeded"
                      ? "font-medium text-foreground"
                      : stage.status === "failed"
                      ? "font-semibold text-destructive"
                      : "text-muted-foreground"
                  )}
                >
                  {stage.label}
                </span>
              </div>
              <span
                className={cn(
                  "shrink-0 text-[11px]",
                  stage.status === "failed"
                    ? "font-medium text-destructive"
                    : stage.status === "running"
                    ? "font-medium text-primary"
                    : "text-muted-foreground"
                )}
              >
                {STAGE_STATUS_TEXT[stage.status]}
              </span>
            </li>
          ))}
        </ul>

        {/* Outcome / error notice */}
        {(isFailed || isCancelled) && job.error ? (
          <div
            role="alert"
            className={cn(
              "mt-3 rounded-lg border px-3 py-2 text-xs leading-relaxed",
              isFailed
                ? "border-destructive/30 bg-destructive/5 text-destructive"
                : "border-border bg-muted/40 text-muted-foreground"
            )}
          >
            {job.error}
          </div>
        ) : null}

        {/* Live region + demo reload disclaimer */}
        <p role="status" aria-live="polite" className="sr-only">
          {title}, {job.progressPercent}% ({job.processedCount}/{job.targetTotalCount} bản ghi).
        </p>

        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          Dữ liệu mẫu · Tiến trình chỉ lưu trong phiên hiện tại (tải lại trang sẽ không giữ tiến trình).
        </p>

        {/* Footer */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <span className="text-xs text-muted-foreground tabular-nums">
            Bắt đầu {job.startedAt} bởi {job.actorName}
          </span>

          {isRunning ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 px-3 text-xs"
              onClick={() => setCancelConfirmOpen(true)}
            >
              Hủy cập nhật
            </Button>
          ) : isSucceeded ? (
            <Button
              type="button"
              size="sm"
              className="h-8 px-3 text-xs"
              onClick={onRerunSearch}
            >
              Tìm thử lại
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              className="h-8 px-3 text-xs"
              onClick={() => onRetryJob(job.mode)}
            >
              Thử lại
            </Button>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={cancelConfirmOpen}
        onOpenChange={setCancelConfirmOpen}
        title="Xác nhận hủy cập nhật chỉ mục?"
        description="Nếu hủy giữa chừng, toàn bộ thay đổi chưa áp dụng sẽ được giữ nguyên trong hàng đợi và lần cập nhật thành công trước đó không bị ảnh hưởng."
        confirmLabel="Xác nhận hủy"
        cancelLabel="Tiếp tục chạy"
        destructive
        onConfirm={() => {
          setCancelConfirmOpen(false);
          onCancelJob();
        }}
      />
    </>
  );
}
