import * as React from "react";
import { WarningCircle } from "@phosphor-icons/react";
import { ConfirmDialog } from "@/component/shared/ConfirmDialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/component/ui/select";
import { Textarea } from "@/component/ui/textarea";
import { cn } from "@/lib/utils";
import type {
  DismissReasonCategory,
  PlaceReportItem,
} from "@/types/placeReports";

const DISMISS_REASON_OPTIONS: Array<{
  value: DismissReasonCategory;
  label: string;
}> = [
  { value: "accurate_current", label: "Thông tin hiện tại đã đúng" },
  { value: "duplicate", label: "Trùng báo cáo khác" },
  { value: "insufficient_evidence", label: "Không đủ bằng chứng" },
  { value: "other", label: "Khác" },
];

const MAX_NOTE_LENGTH = 500;

interface DismissReportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: PlaceReportItem;
  allReports: PlaceReportItem[];
  isSubmitting: boolean;
  onConfirmDismiss: (params: {
    category: DismissReasonCategory;
    duplicateOfCode?: string;
    note: string;
    notifyReporter: boolean;
  }) => Promise<void>;
}

export function DismissReportModal({
  open,
  onOpenChange,
  report,
  allReports,
  isSubmitting,
  onConfirmDismiss,
}: DismissReportModalProps) {
  const [category, setCategory] = React.useState<DismissReasonCategory | null>(
    null
  );
  const [duplicateOfCode, setDuplicateOfCode] = React.useState<string>("");
  const [note, setNote] = React.useState("");
  const [notifyReporter, setNotifyReporter] = React.useState(false);

  const [categoryError, setCategoryError] = React.useState<string | null>(null);
  const [duplicateError, setDuplicateError] = React.useState<string | null>(null);
  const [noteError, setNoteError] = React.useState<string | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [discardConfirmOpen, setDiscardConfirmOpen] = React.useState(false);

  const relatedReports = React.useMemo(
    () => allReports.filter((r) => r.id !== report.id),
    [allReports, report.id]
  );

  const isDirty =
    category !== null ||
    duplicateOfCode !== "" ||
    note.trim() !== "" ||
    notifyReporter;

  const resetForm = () => {
    setCategory(null);
    setDuplicateOfCode("");
    setNote("");
    setNotifyReporter(false);
    setCategoryError(null);
    setDuplicateError(null);
    setNoteError(null);
    setSubmitError(null);
  };

  const handleRequestOpenChange = (nextOpen: boolean) => {
    if (isSubmitting) return;
    if (!nextOpen) {
      if (isDirty) {
        setDiscardConfirmOpen(true);
        return;
      }
      resetForm();
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setCategoryError(null);
    setDuplicateError(null);
    setNoteError(null);
    setSubmitError(null);

    let hasError = false;

    if (!category) {
      setCategoryError("Vui lòng chọn lý do bỏ qua báo cáo.");
      hasError = true;
    }

    if (category === "duplicate" && !duplicateOfCode) {
      setDuplicateError("Vui lòng chọn mã báo cáo trùng liên quan.");
      hasError = true;
    }

    const trimmedNote = note.trim();
    if (!trimmedNote) {
      setNoteError("Vui lòng nhập ghi chú xử lý.");
      hasError = true;
    } else if (trimmedNote.length > MAX_NOTE_LENGTH || note.length > MAX_NOTE_LENGTH) {
      setNoteError(`Ghi chú xử lý không được vượt quá ${MAX_NOTE_LENGTH} ký tự.`);
      hasError = true;
    }

    if (hasError || !category) return;

    try {
      await onConfirmDismiss({
        category,
        duplicateOfCode: category === "duplicate" ? duplicateOfCode : undefined,
        note: trimmedNote,
        notifyReporter,
      });
      resetForm();
      onOpenChange(false);
    } catch (err) {
      // Preserve form state and display error for retry
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Không thể bỏ qua báo cáo. Vui lòng thử lại."
      );
    }
  };

  const isOverLimit = note.length > MAX_NOTE_LENGTH;

  return (
    <>
      <Dialog open={open} onOpenChange={handleRequestOpenChange}>
        <DialogContent className="max-w-[520px] gap-4 p-5 sm:p-6">
          <DialogHeader className="pr-8">
            <DialogTitle className="text-lg font-semibold text-foreground">
              Bỏ qua báo cáo {report.code}?
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Báo cáo về <strong className="text-foreground">{report.placeName}</strong>{" "}
              sẽ chuyển sang <strong className="text-foreground">Đã bỏ qua</strong>. Thông tin địa điểm không thay đổi.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Reason Radio Group */}
            <div className="space-y-2">
              <Label id="dismiss-reason-group-label">
                Lý do <span className="text-destructive">*</span>
              </Label>

              <div
                role="radiogroup"
                aria-labelledby="dismiss-reason-group-label"
                className="space-y-2"
              >
                {DISMISS_REASON_OPTIONS.map((opt) => {
                  const selected = category === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors",
                        selected
                          ? "border-primary bg-primary/[0.04] font-medium text-foreground ring-1 ring-primary/25"
                          : "border-border bg-card text-foreground hover:bg-muted/30"
                      )}
                    >
                      <input
                        type="radio"
                        name="dismiss-reason-category"
                        value={opt.value}
                        checked={selected}
                        disabled={isSubmitting}
                        onChange={() => {
                          setCategory(opt.value);
                          setCategoryError(null);
                          if (opt.value !== "duplicate") {
                            setDuplicateOfCode("");
                            setDuplicateError(null);
                          }
                        }}
                        className="h-4 w-4 accent-primary"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>

              {categoryError ? (
                <p role="alert" className="text-xs text-destructive">
                  {categoryError}
                </p>
              ) : null}
            </div>

            {/* Duplicate report picker */}
            {category === "duplicate" ? (
              <div className="space-y-1.5">
                <Label htmlFor="dismiss-duplicate-select">
                  Mã báo cáo trùng <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={duplicateOfCode}
                  onValueChange={(val) => {
                    setDuplicateOfCode(val);
                    setDuplicateError(null);
                  }}
                  disabled={isSubmitting}
                >
                  <SelectTrigger
                    id="dismiss-duplicate-select"
                    aria-label="Chọn mã báo cáo trùng"
                  >
                    <SelectValue placeholder="Chọn báo cáo liên quan..." />
                  </SelectTrigger>
                  <SelectContent>
                    {relatedReports.map((rel) => (
                      <SelectItem key={rel.id} value={rel.code}>
                        {rel.code} — {rel.placeName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {duplicateError ? (
                  <p role="alert" className="text-xs text-destructive">
                    {duplicateError}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Internal Note */}
            <div className="space-y-1.5">
              <Label htmlFor="dismiss-modal-note">
                Ghi chú xử lý <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="dismiss-modal-note"
                rows={3}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  if (noteError) setNoteError(null);
                }}
                placeholder="Nhập lý do cụ thể hoặc kết quả đối chiếu thực tế..."
                disabled={isSubmitting}
                className={cn(isOverLimit && "border-destructive focus-visible:ring-destructive")}
              />
              <div className="flex items-center justify-between gap-2 text-xs">
                {noteError ? (
                  <span role="alert" className="text-destructive">
                    {noteError}
                  </span>
                ) : (
                  <span className="text-muted-foreground">
                    Chỉ lưu nội bộ cho quản trị viên.
                  </span>
                )}
                <span
                  className={cn(
                    "shrink-0 tabular-nums",
                    isOverLimit ? "font-semibold text-destructive" : "text-muted-foreground"
                  )}
                >
                  {note.length}/{MAX_NOTE_LENGTH}
                </span>
              </div>
            </div>

            {/* Simulated in-app notification checkbox */}
            <div className="space-y-1 rounded-xl border border-border bg-muted/20 px-3.5 py-2.5">
              <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={notifyReporter}
                  disabled={isSubmitting}
                  onChange={(e) => setNotifyReporter(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-primary"
                />
                <span className="space-y-0.5">
                  <span className="block font-medium text-foreground">
                    Gửi thông báo cảm ơn cho người báo cáo
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    Mô phỏng thông báo trong ứng dụng (không gửi email hay tiết lộ ghi chú nội bộ).
                  </span>
                </span>
              </label>
            </div>

            {submitError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
              >
                <WarningCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            ) : null}

            <p className="text-xs text-muted-foreground">
              Dữ liệu mẫu · Thao tác chỉ minh họa
            </p>

            <DialogFooter className="pt-1">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => handleRequestOpenChange(false)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Đang xử lý..." : "Xác nhận bỏ qua"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={discardConfirmOpen}
        onOpenChange={setDiscardConfirmOpen}
        title="Bỏ thay đổi đang nhập?"
        description="Lý do và ghi chú bạn vừa nhập trong hộp thoại bỏ qua báo cáo sẽ không được lưu."
        confirmLabel="Bỏ thay đổi"
        cancelLabel="Ở lại"
        destructive
        onConfirm={() => {
          setDiscardConfirmOpen(false);
          resetForm();
          onOpenChange(false);
        }}
      />
    </>
  );
}
