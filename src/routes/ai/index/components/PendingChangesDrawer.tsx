import * as React from "react";
import { CheckCircle, X } from "@phosphor-icons/react";
import { EmptyState } from "@/component/shared/EmptyState";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import type { PendingIndexChange } from "@/types/aiIndex";

interface PendingChangesDrawerProps {
  open: boolean;
  onClose: () => void;
  changes: PendingIndexChange[];
}

export function PendingChangesDrawer({
  open,
  onClose,
  changes,
}: PendingChangesDrawerProps) {
  const closeBtnRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => closeBtnRef.current?.focus());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label="Danh sách thay đổi chờ cập nhật chỉ mục"
    >
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="fixed inset-y-0 right-0 z-50 flex h-dvh w-full flex-col border-l border-border bg-card text-card-foreground shadow-2xl sm:w-[480px] sm:max-w-full">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-foreground">
              Thay đổi chờ cập nhật ({changes.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Dữ liệu mẫu mô phỏng hàng đợi đồng bộ vào pgvector.
            </p>
          </div>
          <Button
            ref={closeBtnRef}
            type="button"
            variant="ghost"
            size="icon"
            className="h-10 w-10 shrink-0"
            aria-label="Đóng danh sách thay đổi chờ"
            onClick={onClose}
          >
            <X size={19} aria-hidden="true" />
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {changes.length === 0 ? (
            <EmptyState
              title="Không còn thay đổi chờ"
              description="Toàn bộ thay đổi đã được cập nhật vào chỉ mục mô phỏng."
              icon={<CheckCircle size={22} className="text-success" />}
            />
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {changes.map((chg) => (
                <li
                  key={chg.id}
                  className="flex items-start justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="truncate font-medium text-foreground">{chg.entityName}</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="text-[11px]">
                        {chg.entityType}
                      </Badge>
                      <Badge
                        variant={
                          chg.changeType === "Thêm mới"
                            ? "success"
                            : chg.changeType === "Ngừng hiển thị"
                            ? "secondary"
                            : "default"
                        }
                        className="text-[11px]"
                      >
                        {chg.changeSummary ?? chg.changeType}
                      </Badge>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {chg.changedAt}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
