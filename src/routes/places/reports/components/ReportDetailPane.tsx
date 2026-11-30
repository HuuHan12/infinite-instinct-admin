import * as React from "react";
import {
  ArrowLeft,
  ArrowSquareOut,
  CheckCircle,
  Clock,
  ImageBroken,
  Prohibit,
  WarningCircle,
} from "@phosphor-icons/react";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { Card, CardContent } from "@/component/ui/card";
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
  getReportStatusBadgeVariant,
  isReportOverdue48h,
  REPORT_ERROR_TYPE_LABELS,
  REPORT_STATUS_LABELS,
} from "@/mocks/placeReports";
import { DismissReportModal } from "@/routes/places/reports/components/DismissReportModal";
import type {
  DismissReasonCategory,
  PlaceReportItem,
} from "@/types/placeReports";
import type { PlaceItem, PlaceStatus } from "@/types/places";
import { formatNumber } from "@/utils/format";

interface ReportDetailPaneProps {
  report: PlaceReportItem;
  allReports: PlaceReportItem[];
  place: PlaceItem | null;
  internalNoteDraft: string;
  onInternalNoteChange: (val: string) => void;
  actionInFlight: boolean;
  onBackMobile?: () => void;
  onOpenPlaceDrawer: (placeId: string) => void;
  onOpenEditPlace: () => void;
  onStartProcessing: (reportId: string) => Promise<void>;
  onResolveReport: (reportId: string, reason: string) => Promise<void>;
  onDismissReport: (
    reportId: string,
    params: {
      category: DismissReasonCategory;
      duplicateOfCode?: string;
      note: string;
      notifyReporter: boolean;
    }
  ) => Promise<void>;
}

const PLACE_STATUS_LABELS: Record<PlaceStatus, string> = {
  draft: "Nháp",
  review: "Chờ duyệt",
  published: "Đang hiển thị",
  hidden: "Ngừng hiển thị",
};

const PLACE_STATUS_BADGE: Record<
  PlaceStatus,
  "secondary" | "warning" | "success" | "outline"
> = {
  draft: "secondary",
  review: "warning",
  published: "success",
  hidden: "outline",
};

function formatTicket(val: number | null | undefined): string {
  if (val === null || val === undefined) return "Chưa có dữ liệu";
  if (val === 0) return "Miễn phí (0 đ)";
  return `${formatNumber(val)} đ`;
}

export function ReportDetailPane({
  report,
  allReports,
  place,
  internalNoteDraft,
  onInternalNoteChange,
  actionInFlight,
  onBackMobile,
  onOpenPlaceDrawer,
  onOpenEditPlace,
  onStartProcessing,
  onResolveReport,
  onDismissReport,
}: ReportDetailPaneProps) {
  const [lightboxImage, setLightboxImage] = React.useState<{
    url: string;
    caption: string;
  } | null>(null);
  const [failedImageIds, setFailedImageIds] = React.useState<Record<string, boolean>>(
    {}
  );

  // Confirmation dialogs state
  const [resolveDialogOpen, setResolveDialogOpen] = React.useState(false);
  const [resolveReason, setResolveReason] = React.useState("");
  const [resolveError, setResolveError] = React.useState<string | null>(null);

  const [dismissDialogOpen, setDismissDialogOpen] = React.useState(false);

  const isOverdue = isReportOverdue48h(report);
  const isFinished =
    report.status === "resolved" || report.status === "dismissed";

  const renderComparison = () => {
    const suggested = report.suggested;

    if (!suggested) {
      return (
        <div className="rounded-lg border border-dashed border-border bg-muted/20 px-3.5 py-3 text-xs text-muted-foreground">
          Báo cáo chỉ có mô tả tự do, không có giá trị đề xuất cấu trúc. Vui lòng đối chiếu nội dung mô tả phía trên trước khi chỉnh sửa địa điểm.
        </div>
      );
    }

    let currentLabel = "Chưa có dữ liệu";
    let suggestedLabel = "Không có đề xuất";

    if (report.errorType === "wrong_hours") {
      currentLabel = place?.openingHours ?? "Chưa có dữ liệu";
      suggestedLabel = suggested.openingHours ?? "Không có đề xuất";
    } else if (report.errorType === "wrong_price") {
      currentLabel = formatTicket(place?.ticketPriceVND);
      suggestedLabel =
        suggested.ticketPriceVND !== undefined
          ? formatTicket(suggested.ticketPriceVND)
          : "Không có đề xuất";
    } else if (report.errorType === "wrong_location") {
      const currCoord = place?.coordinates
        ? `${place.coordinates.lat}, ${place.coordinates.lng}`
        : "Chưa có tọa độ";
      currentLabel = place ? `${place.address} (${currCoord})` : currCoord;
      const sugCoord = suggested.coordinates
        ? `${suggested.coordinates.lat}, ${suggested.coordinates.lng}`
        : "";
      suggestedLabel = [suggested.address, sugCoord ? `(${sugCoord})` : ""]
        .filter(Boolean)
        .join(" ");
    } else if (report.errorType === "closed") {
      currentLabel = place
        ? PLACE_STATUS_LABELS[place.status]
        : "Không xác định";
      suggestedLabel = suggested.closedNote ?? "Báo cáo đã đóng cửa";
    }

    return (
      <div className="space-y-2">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-muted/20 p-3.5">
            <p className="text-xs font-medium text-muted-foreground">Hiện tại</p>
            <p className="mt-1 text-base font-semibold text-foreground tabular-nums">
              {currentLabel}
            </p>
          </div>
          <div className="rounded-xl border border-primary/40 bg-primary/[0.03] p-3.5">
            <p className="text-xs font-medium text-primary">Theo báo cáo</p>
            <p className="mt-1 text-base font-semibold text-primary tabular-nums">
              {suggestedLabel}
            </p>
          </div>
        </div>
        {report.errorType === "closed" ? (
          <p className="text-xs text-muted-foreground">
            Lưu ý: Hệ thống không tự động chuyển địa điểm sang Ngừng hiển thị khi có báo cáo đóng cửa; quản trị viên cần xác minh trước khi đổi trạng thái.
          </p>
        ) : null}
      </div>
    );
  };

  const handleConfirmResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    setResolveError(null);
    if (!report.editedFromReport && !resolveReason.trim()) {
      setResolveError(
        "Vui lòng nhập lý do (ví dụ: thông tin hiện tại đã đúng) khi chưa sửa địa điểm."
      );
      return;
    }
    try {
      await onResolveReport(report.id, resolveReason.trim());
      setResolveDialogOpen(false);
      setResolveReason("");
    } catch (err) {
      setResolveError(
        err instanceof Error ? err.message : "Không thể đánh dấu đã xử lý."
      );
    }
  };

  return (
    <div className="space-y-4">
      {onBackMobile ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1.5 px-2 lg:hidden"
          onClick={onBackMobile}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Quay lại danh sách</span>
        </Button>
      ) : null}

      {/* Card 1: Report Summary & Evidence */}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-foreground tabular-nums">
                Báo cáo <span className="text-muted-foreground">{report.code}</span>
              </h2>
              <Badge variant={getReportStatusBadgeVariant(report.status)}>
                • {REPORT_STATUS_LABELS[report.status]}
              </Badge>
              {isOverdue ? (
                <Badge variant="warning" className="gap-1">
                  <Clock size={12} aria-hidden="true" />
                  <span>Quá 48 giờ</span>
                </Badge>
              ) : null}
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              Gửi {report.submittedFullLabel}
            </span>
          </div>

          <div className="grid gap-3 border-t border-border pt-3 sm:grid-cols-2">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-muted-foreground">Loại lỗi</p>
              <p className="text-sm font-semibold text-foreground">
                {REPORT_ERROR_TYPE_LABELS[report.errorType]}
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-muted-foreground">Người báo cáo</p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {report.reporterInitials}
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {report.reporterUsername}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {report.reporterTotalReports} báo cáo · {report.reporterAcceptedReports}{" "}
                  được chấp nhận (tham khảo)
                </span>
              </div>
            </div>
          </div>

          <blockquote className="rounded-xl bg-muted/40 px-4 py-3 text-sm leading-relaxed text-foreground">
            “{report.description}”
          </blockquote>

          {report.evidenceImages.length > 0 ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Ảnh minh chứng ({report.evidenceImages.length})
                </p>
                <span className="text-[11px] text-muted-foreground">
                  Ảnh do người dùng gửi — chưa được xác thực
                </span>
              </div>
              <div className="flex flex-wrap gap-3">
                {report.evidenceImages.map((img) => {
                  const hasFailed = Boolean(failedImageIds[img.id]);
                  return hasFailed ? (
                    <div
                      key={img.id}
                      className="flex h-20 w-28 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border bg-muted/30 p-2 text-center text-[11px] text-muted-foreground"
                    >
                      <ImageBroken size={18} aria-hidden="true" />
                      <span>Lỗi tải ảnh</span>
                    </div>
                  ) : (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() =>
                        setLightboxImage({ url: img.url, caption: img.caption })
                      }
                      className="group relative h-20 w-28 cursor-pointer overflow-hidden rounded-lg border border-border bg-muted transition-transform hover:scale-[1.02]"
                      aria-label={`Xem lớn: ${img.caption}`}
                    >
                      <img
                        src={img.url}
                        alt={img.caption}
                        className="h-full w-full object-cover"
                        onError={() =>
                          setFailedImageIds((prev) => ({ ...prev, [img.id]: true }))
                        }
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Card 2: Related Place + Side-by-Side Comparison */}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-foreground">
                  {place?.name ?? report.placeName}
                </h3>
                {place ? (
                  <Badge variant={PLACE_STATUS_BADGE[place.status]}>
                    • {PLACE_STATUS_LABELS[place.status]}
                  </Badge>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                {place?.location ?? report.placeLocation}
              </p>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="gap-1.5 text-primary hover:text-primary"
              onClick={() => onOpenPlaceDrawer(report.placeId)}
            >
              <span>Mở địa điểm</span>
              <ArrowSquareOut size={15} aria-hidden="true" />
            </Button>
          </div>

          {renderComparison()}
        </CardContent>
      </Card>

      {/* Card 3: Processing / Action or Read-only History */}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          {isFinished ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-foreground">
                  Kết quả &amp; Lịch sử xử lý
                </h3>
                <Badge variant={getReportStatusBadgeVariant(report.status)}>
                  {report.status === "resolved" ? "Đã xử lý" : "Đã bỏ qua"}
                </Badge>
              </div>

              {report.resolutionReason || report.dismissReason ? (
                <div className="rounded-xl border border-border bg-muted/30 p-3.5 text-sm">
                  <p className="text-xs font-medium text-muted-foreground">
                    {report.status === "resolved" ? "Kết luận xử lý" : "Lý do bỏ qua"}
                  </p>
                  <p className="mt-1 text-foreground">
                    {report.status === "resolved"
                      ? report.resolutionReason
                      : report.dismissReason}
                  </p>
                </div>
              ) : null}

              {report.internalNote ? (
                <div className="rounded-xl border border-border bg-card p-3.5 text-sm">
                  <p className="text-xs font-medium text-muted-foreground">
                    Ghi chú nội bộ
                  </p>
                  <p className="mt-1 text-foreground">{report.internalNote}</p>
                </div>
              ) : null}

              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Nhật ký thao tác
                </p>
                <ul className="space-y-2.5 border-l-2 border-border pl-3.5">
                  {report.history.map((entry) => (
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
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-foreground">
                  Ghi chú xử lý
                </h3>
                <span className="text-xs text-muted-foreground">
                  Bắt buộc nhập lý do khi bỏ qua
                </span>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="report-internal-note" className="sr-only">
                  Ghi chú xử lý nội bộ
                </Label>
                <Textarea
                  id="report-internal-note"
                  rows={3}
                  value={internalNoteDraft}
                  onChange={(e) => onInternalNoteChange(e.target.value)}
                  placeholder="Nhập ghi chú nội bộ về quá trình đối chiếu thông tin..."
                  disabled={actionInFlight}
                />
              </div>

              {report.editedFromReport ? (
                <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/5 px-3 py-2 text-xs text-success">
                  <CheckCircle size={15} weight="fill" aria-hidden="true" />
                  <span>
                    Đã lưu chỉnh sửa địa điểm từ báo cáo này. Bấm{" "}
                    <strong>Đánh dấu đã xử lý</strong> để hoàn tất quy trình.
                  </span>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  {report.status === "pending" ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={actionInFlight}
                      onClick={() => void onStartProcessing(report.id)}
                    >
                      Tiếp nhận xử lý
                    </Button>
                  ) : null}

                  <Button
                    type="button"
                    variant="outline"
                    disabled={actionInFlight || !place}
                    onClick={onOpenEditPlace}
                  >
                    Sửa địa điểm
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={actionInFlight}
                    onClick={() => setDismissDialogOpen(true)}
                  >
                    <Prohibit size={15} aria-hidden="true" />
                    <span>Bỏ qua báo cáo</span>
                  </Button>

                  <Button
                    type="button"
                    disabled={actionInFlight}
                    onClick={() => {
                      setResolveError(null);
                      setResolveReason(
                        report.editedFromReport
                          ? "Đã đối chiếu và cập nhật thông tin địa điểm."
                          : ""
                      );
                      setResolveDialogOpen(true);
                    }}
                  >
                    <CheckCircle size={15} aria-hidden="true" />
                    <span>Đánh dấu đã xử lý</span>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Lightbox Modal for Evidence Image */}
      <Dialog
        open={Boolean(lightboxImage)}
        onOpenChange={(open) => !open && setLightboxImage(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader className="pr-8">
            <DialogTitle>Ảnh minh chứng ({report.code})</DialogTitle>
            <DialogDescription>
              {lightboxImage?.caption} · Ảnh do người dùng gửi, chưa xác thực
            </DialogDescription>
          </DialogHeader>
          {lightboxImage ? (
            <img
              src={lightboxImage.url}
              alt={lightboxImage.caption}
              className="max-h-[65dvh] w-full rounded-lg border border-border object-contain bg-muted/30"
            />
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Confirm Resolve Dialog */}
      <Dialog
        open={resolveDialogOpen}
        onOpenChange={(open) => !actionInFlight && setResolveDialogOpen(open)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader className="pr-8">
            <DialogTitle>Xác nhận đánh dấu đã xử lý?</DialogTitle>
            <DialogDescription>
              {report.editedFromReport
                ? `Xác nhận hoàn tất xử lý báo cáo ${report.code}.`
                : `Báo cáo ${report.code} chưa thực hiện chỉnh sửa địa điểm. Vui lòng ghi rõ lý do hoàn tất (ví dụ: thông tin hiện tại đã đúng).`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmResolve} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="resolve-reason-input">
                {report.editedFromReport ? "Ghi chú kết luận" : "Lý do hoàn tất *"}
              </Label>
              <Textarea
                id="resolve-reason-input"
                rows={3}
                value={resolveReason}
                onChange={(e) => setResolveReason(e.target.value)}
                placeholder="VD: Đã kiểm tra thực tế, thông tin hiện tại trên hệ thống đã chính xác."
              />
            </div>

            {resolveError ? (
              <p role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
                <WarningCircle size={14} aria-hidden="true" />
                <span>{resolveError}</span>
              </p>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={actionInFlight}
                onClick={() => setResolveDialogOpen(false)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={actionInFlight}>
                {actionInFlight ? "Đang xử lý..." : "Xác nhận hoàn tất"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dismiss Report Modal */}
      <DismissReportModal
        key={report.id}
        open={dismissDialogOpen}
        onOpenChange={setDismissDialogOpen}
        report={report}
        allReports={allReports}
        isSubmitting={actionInFlight}
        onConfirmDismiss={(params) => onDismissReport(report.id, params)}
      />
    </div>
  );
}
