import * as React from "react";
import { toast } from "sonner";
import {
  CaretLeft,
  CaretRight,
  Check,
  CheckCircle,
  Copy,
  DownloadSimple,
  Info,
  UploadSimple,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react";
import { ConfirmDialog } from "@/component/shared/ConfirmDialog";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/component/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/component/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/component/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/component/ui/tooltip";
import {
  buildErrorReportCsv,
  MAX_CSV_BYTES,
  parseAndValidateCsv,
  SAMPLE_CSV_CONTENT,
  validateRawImportRecords,
  type ParsedImportResult,
} from "@/lib/csvImport";
import { cn } from "@/lib/utils";
import { OSM_MOCK_FIXTURES, type OsmRegionKey } from "@/mocks/osmImport";
import { PlaceStatusBadge } from "@/routes/places/components/PlaceStatusBadge";
import type { BatchImportPlaceInput, BatchImportResult } from "@/services/placesService";
import type { PlaceItem } from "@/types/places";
import { formatNumber } from "@/utils/format";

interface ImportPlacesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingPlaces: PlaceItem[];
  onImportConfirm: (
    items: BatchImportPlaceInput[],
    sourceLabel: string,
    confirmationToken: string
  ) => Promise<BatchImportResult>;
  onViewImportedBatch: (batchId: string) => void;
}

type PreviewTab = "all" | "valid" | "error" | "duplicate";
const PREVIEW_PAGE_SIZE = 8;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ImportPlacesDialog({
  open,
  onOpenChange,
  existingPlaces,
  onImportConfirm,
  onViewImportedBatch,
}: ImportPlacesDialogProps) {
  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [source, setSource] = React.useState<"csv" | "osm">("csv");

  // CSV state
  const [selectedFile, setSelectedFile] = React.useState<{
    name: string;
    size: number;
    rawText: string;
  } | null>(null);
  const [dragActive, setDragActive] = React.useState(false);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // OSM state
  const [osmRegion, setOsmRegion] = React.useState<OsmRegionKey | "">("");

  // Step 2 Preview state
  const [parseResult, setParseResult] = React.useState<ParsedImportResult | null>(null);
  const [previewTab, setPreviewTab] = React.useState<PreviewTab>("all");
  const [previewPage, setPreviewPage] = React.useState(1);
  const [skipInvalidAndDuplicates, setSkipInvalidAndDuplicates] = React.useState(true);

  // Step 3 & Submit state
  const [submitting, setSubmitting] = React.useState(false);
  const [importSuccess, setImportSuccess] = React.useState<{
    batchId: string;
    count: number;
    skipped: number;
  } | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [storeDriftDetected, setStoreDriftDetected] = React.useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = React.useState(false);
  const inFlightRef = React.useRef(false);
  const confirmationTokenRef = React.useRef<string>("");

  const resetPreviewState = React.useCallback(() => {
    setParseResult(null);
    setPreviewTab("all");
    setPreviewPage(1);
    setSkipInvalidAndDuplicates(true);
    setSubmitError(null);
    setStoreDriftDetected(false);
    confirmationTokenRef.current = "";
  }, []);

  const resetAll = React.useCallback(() => {
    setStep(1);
    setSource("csv");
    setSelectedFile(null);
    setDragActive(false);
    setFileError(null);
    setOsmRegion("");
    resetPreviewState();
    setSubmitting(false);
    setImportSuccess(null);
    inFlightRef.current = false;
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [resetPreviewState]);

  const hasProgress =
    importSuccess === null &&
    (selectedFile !== null || parseResult !== null || osmRegion !== "");

  const handleRequestClose = (nextOpen: boolean) => {
    if (!nextOpen && submitting) return;
    if (!nextOpen && hasProgress) {
      setConfirmCancelOpen(true);
      return;
    }
    if (!nextOpen) {
      resetAll();
    }
    onOpenChange(nextOpen);
  };

  const handleSourceChange = (nextSource: "csv" | "osm") => {
    if (nextSource === source) return;
    setSource(nextSource);
    setSelectedFile(null);
    setFileError(null);
    setOsmRegion("");
    resetPreviewState();
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const processCsvFile = async (file: File) => {
    setFileError(null);
    resetPreviewState();

    if (!file.name.toLowerCase().endsWith(".csv") && file.type !== "text/csv") {
      setSelectedFile(null);
      setFileError("Vui lòng chọn tệp định dạng .csv.");
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      setFileError("Tệp CSV rỗng (0 byte).");
      return;
    }

    if (file.size > MAX_CSV_BYTES) {
      setSelectedFile(null);
      setFileError("Tệp vượt quá giới hạn tối đa 5 MB.");
      return;
    }

    try {
      const text = await file.text();
      const result = parseAndValidateCsv(text, existingPlaces);
      if (result.fatalError) {
        setSelectedFile({ name: file.name, size: file.size, rawText: text });
        setFileError(result.fatalError);
        return;
      }
      setSelectedFile({ name: file.name, size: file.size, rawText: text });
      setParseResult(result);
    } catch {
      setSelectedFile(null);
      setFileError("Không thể đọc nội dung tệp CSV. Vui lòng thử lại.");
    }
  };

  const handleOsmRegionChange = (regionKey: OsmRegionKey) => {
    setOsmRegion(regionKey);
    setFileError(null);
    resetPreviewState();
    const fixture = OSM_MOCK_FIXTURES[regionKey];
    const result = validateRawImportRecords(fixture.records, existingPlaces);
    setParseResult(result);
  };

  const handleDownloadSampleCsv = () => {
    try {
      const blob = new Blob([SAMPLE_CSV_CONTENT], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "mau-dia-diem.csv";
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Đã tải tệp mẫu mau-dia-diem.csv.");
    } catch {
      toast.error("Không thể tạo tệp mẫu CSV trên trình duyệt.");
    }
  };

  const handleDownloadErrorReport = () => {
    if (!parseResult) return;
    const problemCount = parseResult.errorCount + parseResult.duplicateCount;
    if (problemCount === 0) return;

    try {
      const csvReport = buildErrorReportCsv(parseResult.rows);
      if (!csvReport) {
        toast.error("Không có dữ liệu lỗi để xuất báo cáo.");
        return;
      }
      const blob = new Blob([csvReport], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "bao-cao-loi-nhap-dia-diem.csv";
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Đã tải báo cáo lỗi (.csv).");
    } catch {
      toast.error("Không thể xuất tệp báo cáo lỗi.");
    }
  };

  // Filtered rows for Step 2 Preview Tab
  const filteredPreviewRows = React.useMemo(() => {
    if (!parseResult) return [];
    if (previewTab === "all") return parseResult.rows;
    return parseResult.rows.filter((r) => r.status === previewTab);
  }, [parseResult, previewTab]);

  const totalPreviewPages = Math.max(
    1,
    Math.ceil(filteredPreviewRows.length / PREVIEW_PAGE_SIZE)
  );
  const safePreviewPage = Math.min(previewPage, totalPreviewPages);
  const paginatedPreviewRows = React.useMemo(() => {
    const start = (safePreviewPage - 1) * PREVIEW_PAGE_SIZE;
    return filteredPreviewRows.slice(start, start + PREVIEW_PAGE_SIZE);
  }, [filteredPreviewRows, safePreviewPage]);

  const previewStart =
    filteredPreviewRows.length === 0 ? 0 : (safePreviewPage - 1) * PREVIEW_PAGE_SIZE + 1;
  const previewEnd = Math.min(
    safePreviewPage * PREVIEW_PAGE_SIZE,
    filteredPreviewRows.length
  );

  // Accepted rows transferred to Step 3
  const rowsToImport = React.useMemo(() => {
    if (!parseResult) return [];
    return parseResult.rows.filter(
      (r) => r.status === "valid" && Boolean(r.normalized)
    );
  }, [parseResult]);

  const problemCount = parseResult
    ? parseResult.errorCount + parseResult.duplicateCount
    : 0;
  const canProceedToStep3 =
    Boolean(parseResult) &&
    rowsToImport.length > 0 &&
    (problemCount === 0 || skipInvalidAndDuplicates);

  const excludedCount = parseResult ? parseResult.totalDataRows - rowsToImport.length : 0;

  const sourceLabel =
    source === "csv"
      ? `CSV: ${selectedFile?.name ?? "file.csv"}`
      : `OSM mô phỏng: ${osmRegion ? OSM_MOCK_FIXTURES[osmRegion].regionLabel : ""}`;

  const goToStep3 = () => {
    confirmationTokenRef.current = `confirm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setSubmitError(null);
    setStoreDriftDetected(false);
    setStep(3);
  };

  const handleConfirmImport = async () => {
    if (inFlightRef.current || submitting || !parseResult || rowsToImport.length === 0) {
      return;
    }

    // Re-check duplicates against current store in case mock store changed since preview
    const freshCheck =
      source === "csv" && selectedFile
        ? parseAndValidateCsv(selectedFile.rawText, existingPlaces)
        : source === "osm" && osmRegion
        ? validateRawImportRecords(OSM_MOCK_FIXTURES[osmRegion].records, existingPlaces)
        : null;

    if (
      freshCheck &&
      (freshCheck.validCount !== parseResult.validCount ||
        freshCheck.duplicateCount !== parseResult.duplicateCount ||
        freshCheck.errorCount !== parseResult.errorCount)
    ) {
      setParseResult(freshCheck);
      setStoreDriftDetected(true);
      setSubmitError(
        "Dữ liệu trong kho đã thay đổi kể từ lúc xem trước. Vui lòng xem lại danh sách trước khi nhập."
      );
      return;
    }

    inFlightRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    setStoreDriftDetected(false);

    try {
      const payload: BatchImportPlaceInput[] = rowsToImport
        .map((r) => r.normalized)
        .filter((item): item is NonNullable<typeof item> => Boolean(item));
      const result = await onImportConfirm(
        payload,
        sourceLabel,
        confirmationTokenRef.current
      );
      setImportSuccess({
        batchId: result.batchId,
        count: result.items.length,
        skipped: excludedCount,
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Đã xảy ra lỗi khi nhập dữ liệu."
      );
    } finally {
      setSubmitting(false);
      inFlightRef.current = false;
    }
  };

  const STEPS = [
    { num: 1 as const, label: "Tải tệp lên" },
    { num: 2 as const, label: "Kiểm tra" },
    { num: 3 as const, label: "Xác nhận" },
  ];

  const PREVIEW_TABS: Array<{ value: PreviewTab; label: string; count: number }> = [
    { value: "all", label: "Tất cả", count: parseResult?.totalDataRows ?? 0 },
    { value: "valid", label: "Hợp lệ", count: parseResult?.validCount ?? 0 },
    { value: "error", label: "Lỗi", count: parseResult?.errorCount ?? 0 },
    { value: "duplicate", label: "Trùng", count: parseResult?.duplicateCount ?? 0 },
  ];

  return (
    <>
      <Dialog open={open} onOpenChange={handleRequestClose}>
        <DialogContent className="flex max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
          {/* Header + Stepper */}
          <div className="shrink-0 border-b border-border px-5 pb-4 pt-5 sm:px-6">
            <DialogHeader className="pr-8">
              <DialogTitle>Nhập dữ liệu địa điểm</DialogTitle>
              <DialogDescription className="sr-only">
                Quy trình 3 bước nhập địa điểm từ CSV hoặc nguồn OSM mô phỏng
              </DialogDescription>
            </DialogHeader>

            <ol
              aria-label="Tiến trình nhập dữ liệu"
              className="mt-4 flex flex-wrap items-center gap-2 sm:gap-3"
            >
              {STEPS.map((s, idx) => {
                const isActive = step === s.num && importSuccess === null;
                const isDone = step > s.num || importSuccess !== null;
                return (
                  <React.Fragment key={s.num}>
                    {idx > 0 ? (
                      <span
                        className="hidden h-px flex-1 bg-border sm:block"
                        aria-hidden="true"
                      />
                    ) : null}
                    <li className="flex items-center gap-2 text-xs sm:text-sm">
                      <span
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                          isDone
                            ? "bg-success text-white"
                            : isActive
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {isDone ? <Check size={13} weight="bold" aria-hidden="true" /> : s.num}
                      </span>
                      <span
                        className={cn(
                          isActive
                            ? "font-semibold text-foreground"
                            : "font-medium text-muted-foreground"
                        )}
                      >
                        {s.label}
                      </span>
                    </li>
                  </React.Fragment>
                );
              })}
            </ol>
          </div>

          {/* Scrollable Body */}
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
            {importSuccess !== null ? (
              <div className="space-y-4 py-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-success-soft)] text-success">
                  <CheckCircle size={28} weight="fill" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-semibold text-foreground">
                    Đã nhập thành công {formatNumber(importSuccess.count)} địa điểm vào Nháp
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Đã bỏ qua{" "}
                    <strong className="tabular-nums">
                      {formatNumber(importSuccess.skipped)}
                    </strong>{" "}
                    dòng lỗi/trùng · Đợt nhập:{" "}
                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                      {importSuccess.batchId}
                    </code>
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
                  Dữ liệu mẫu chỉ lưu trong bộ nhớ phiên hiện tại và sẽ{" "}
                  <strong>không được giữ lại</strong> sau khi tải lại trang.
                </div>
              </div>
            ) : step === 1 ? (
              <>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">Chọn nguồn</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => handleSourceChange("csv")}
                      aria-pressed={source === "csv"}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                        source === "csv"
                          ? "border-primary bg-accent/40"
                          : "border-border bg-card hover:bg-muted/40"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                          source === "csv" ? "border-primary bg-primary" : "border-input"
                        )}
                        aria-hidden="true"
                      >
                        {source === "csv" ? (
                          <span className="h-1.5 w-1.5 rounded-full bg-white" />
                        ) : null}
                      </span>
                      <span className="text-sm font-medium text-foreground">File CSV</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSourceChange("osm")}
                      aria-pressed={source === "osm"}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                        source === "osm"
                          ? "border-primary bg-accent/40"
                          : "border-border bg-card hover:bg-muted/40"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                          source === "osm" ? "border-primary bg-primary" : "border-input"
                        )}
                        aria-hidden="true"
                      >
                        {source === "osm" ? (
                          <span className="h-1.5 w-1.5 rounded-full bg-white" />
                        ) : null}
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        OpenStreetMap (OSM)
                      </span>
                    </button>
                  </div>
                </div>

                {source === "csv" ? (
                  <div className="space-y-3">
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragActive(false);
                        const dropped = e.dataTransfer.files?.[0];
                        if (dropped) {
                          void processCsvFile(dropped);
                        }
                      }}
                      className={cn(
                        "flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-7 text-center transition-colors",
                        dragActive
                          ? "border-primary bg-accent/50"
                          : "border-border bg-background/60"
                      )}
                    >
                      <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-accent text-primary">
                        <UploadSimple size={20} aria-hidden="true" />
                      </div>
                      <p className="text-sm text-foreground">
                        Kéo thả file <code className="font-mono">.csv</code> vào đây hoặc{" "}
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="cursor-pointer font-semibold text-primary hover:underline"
                        >
                          Chọn file
                        </button>
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Tối đa 5 MB · 2.000 dòng dữ liệu (không tính header)
                      </p>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".csv,text/csv"
                        aria-label="Chọn file CSV địa điểm"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void processCsvFile(f);
                        }}
                      />
                    </div>

                    {selectedFile ? (
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <Badge variant="success" className="rounded-md font-mono text-[11px]">
                            CSV
                          </Badge>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {selectedFile.name}
                            </p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                              {formatFileSize(selectedFile.size)}
                              {parseResult
                                ? ` · ${formatNumber(parseResult.totalDataRows)} dòng`
                                : ""}
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedFile(null);
                            resetPreviewState();
                            setFileError(null);
                            if (fileInputRef.current) fileInputRef.current.value = "";
                          }}
                        >
                          Gỡ
                        </Button>
                      </div>
                    ) : null}

                    <div>
                      <button
                        type="button"
                        onClick={handleDownloadSampleCsv}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                      >
                        <DownloadSimple size={15} aria-hidden="true" />
                        <span>Tải file mẫu CSV</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-xl border border-border p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-foreground">Chọn khu vực dữ liệu</p>
                      <Badge variant="warning">Nguồn OSM mô phỏng</Badge>
                    </div>
                    <Select
                      value={osmRegion}
                      onValueChange={(v) => handleOsmRegionChange(v as OsmRegionKey)}
                    >
                      <SelectTrigger aria-label="Chọn khu vực OSM mô phỏng">
                        <SelectValue placeholder="Chọn tỉnh/thành phố mẫu..." />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(OSM_MOCK_FIXTURES).map((fix) => (
                          <SelectItem key={fix.regionKey} value={fix.regionKey}>
                            {fix.regionLabel} ({fix.records.length} địa điểm mẫu)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Dùng fixture mẫu nội bộ để minh họa kiểm tra dữ liệu, không kết nối hoặc gọi
                      API OpenStreetMap thật.
                    </p>
                  </div>
                )}

                {fileError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-[var(--color-destructive-soft)] p-3 text-xs text-destructive"
                  >
                    <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" />
                    <span>{fileError}</span>
                  </div>
                ) : null}

                <div className="flex items-start gap-2 rounded-lg border border-border bg-accent/50 p-3 text-xs text-accent-foreground">
                  <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    Mọi địa điểm nhập vào sẽ ở trạng thái <strong>Nháp</strong>, chưa hiển thị cho
                    người dùng.
                  </span>
                </div>
              </>
            ) : step === 2 && parseResult ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="rounded-xl bg-[var(--color-success-soft)] px-4 py-3 text-left">
                    <p className="text-2xl font-semibold text-success tabular-nums">
                      {formatNumber(parseResult.validCount)}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-success">dòng hợp lệ</p>
                  </div>
                  <div className="rounded-xl bg-[var(--color-destructive-soft)] px-4 py-3 text-left">
                    <p className="text-2xl font-semibold text-destructive tabular-nums">
                      {formatNumber(parseResult.errorCount)}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-destructive">dòng lỗi</p>
                  </div>
                  <div className="rounded-xl bg-[var(--color-warning-soft)] px-4 py-3 text-left">
                    <p className="text-2xl font-semibold text-warning tabular-nums">
                      {formatNumber(parseResult.duplicateCount)}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-warning">
                      dòng trùng địa điểm có sẵn
                    </p>
                  </div>
                </div>

                <div
                  role="tablist"
                  aria-label="Lọc kết quả xem trước"
                  className="flex items-center gap-1 overflow-x-auto border-b border-border"
                >
                  {PREVIEW_TABS.map((tab) => {
                    const active = previewTab === tab.value;
                    return (
                      <button
                        key={tab.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setPreviewTab(tab.value);
                          setPreviewPage(1);
                        }}
                        className={cn(
                          "inline-flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-3 pb-2.5 pt-1 text-sm transition-colors",
                          active
                            ? "border-primary font-semibold text-primary"
                            : "border-transparent font-normal text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <span>{tab.label}</span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {formatNumber(tab.count)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="overflow-hidden rounded-xl border border-border">
                  {filteredPreviewRows.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                      Không có dòng nào thuộc nhóm này.
                    </div>
                  ) : (
                    <>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-14">Dòng</TableHead>
                            <TableHead>Tên</TableHead>
                            <TableHead>Tỉnh/thành</TableHead>
                            <TableHead>Loại</TableHead>
                            <TableHead>Tọa độ</TableHead>
                            <TableHead>Kết quả</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {paginatedPreviewRows.map((row) => {
                            const coordsDisplay =
                              row.raw.lat !== "" && row.raw.lng !== ""
                                ? `${row.raw.lat}, ${row.raw.lng}`
                                : "—";
                            return (
                              <TableRow
                                key={row.rowNumber}
                                className={cn(
                                  row.status === "error" &&
                                    "bg-[var(--color-destructive-soft)]/45 hover:bg-[var(--color-destructive-soft)]/65",
                                  row.status === "duplicate" &&
                                    "bg-[var(--color-warning-soft)]/45 hover:bg-[var(--color-warning-soft)]/65"
                                )}
                              >
                                <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                                  {row.rowNumber}
                                </TableCell>
                                <TableCell className="max-w-[140px] truncate font-medium">
                                  {row.raw.name || "—"}
                                </TableCell>
                                <TableCell className="whitespace-nowrap text-xs">
                                  {row.raw.province || "—"}
                                </TableCell>
                                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                                  {row.raw.category || "—"}
                                </TableCell>
                                <TableCell className="whitespace-nowrap text-xs tabular-nums">
                                  {coordsDisplay}
                                </TableCell>
                                <TableCell className="min-w-[190px] text-xs">
                                  {row.status === "valid" ? (
                                    <div className="space-y-0.5">
                                      <span className="inline-flex items-center gap-1 font-medium text-success">
                                        <CheckCircle size={14} weight="fill" aria-hidden="true" />
                                        <span>Hợp lệ</span>
                                      </span>
                                      {row.warnings.length > 0 ? (
                                        <p className="text-[11px] text-muted-foreground">
                                          {row.warnings[0]}
                                        </p>
                                      ) : null}
                                    </div>
                                  ) : row.status === "duplicate" ? (
                                    <div className="space-y-0.5">
                                      <span className="inline-flex items-center gap-1 font-medium text-warning">
                                        <Copy size={14} weight="fill" aria-hidden="true" />
                                        <span>
                                          {row.duplicateKind === "in_file"
                                            ? "Trùng trong tệp"
                                            : "Trùng: đã có địa điểm"}
                                        </span>
                                      </span>
                                      {row.duplicateReason ? (
                                        <p className="text-[11px] text-muted-foreground">
                                          {row.duplicateReason}
                                        </p>
                                      ) : null}
                                    </div>
                                  ) : (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="inline-flex items-center gap-1 font-medium text-destructive">
                                        <XCircle size={14} weight="fill" aria-hidden="true" />
                                        <span>Lỗi: {row.errors[0]}</span>
                                      </span>
                                      {row.errors.length > 1 ? (
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <button
                                              type="button"
                                              className="cursor-help rounded bg-destructive/15 px-1.5 py-0.5 text-[11px] font-medium text-destructive"
                                            >
                                              +{row.errors.length - 1} lỗi
                                            </button>
                                          </TooltipTrigger>
                                          <TooltipContent className="max-w-xs">
                                            {row.errors.join("; ")}
                                          </TooltipContent>
                                        </Tooltip>
                                      ) : null}
                                    </div>
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>

                      {filteredPreviewRows.length > PREVIEW_PAGE_SIZE ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-3.5 py-2.5 text-xs text-muted-foreground">
                          <span className="tabular-nums">
                            Hiển thị {previewStart}–{previewEnd} trên{" "}
                            {formatNumber(filteredPreviewRows.length)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-8 w-8"
                              disabled={safePreviewPage <= 1}
                              aria-label="Trang preview trước"
                              onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                            >
                              <CaretLeft size={14} aria-hidden="true" />
                            </Button>
                            <span className="px-1 tabular-nums">
                              {safePreviewPage} / {totalPreviewPages}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-8 w-8"
                              disabled={safePreviewPage >= totalPreviewPages}
                              aria-label="Trang preview sau"
                              onClick={() =>
                                setPreviewPage((p) => Math.min(totalPreviewPages, p + 1))
                              }
                            >
                              <CaretRight size={14} aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {problemCount > 0 ? (
                    <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
                      <input
                        type="checkbox"
                        checked={skipInvalidAndDuplicates}
                        onChange={(e) => setSkipInvalidAndDuplicates(e.target.checked)}
                        className="h-4 w-4 rounded border-input"
                      />
                      <span>Bỏ qua dòng lỗi và dòng trùng</span>
                    </label>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Tất cả dòng đều hợp lệ, sẵn sàng nhập.
                    </span>
                  )}

                  {problemCount > 0 ? (
                    <button
                      type="button"
                      onClick={handleDownloadErrorReport}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                    >
                      <DownloadSimple size={15} aria-hidden="true" />
                      <span>Tải báo cáo lỗi (.csv)</span>
                    </button>
                  ) : null}
                </div>

                {rowsToImport.length === 0 ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-destructive/40 bg-[var(--color-destructive-soft)] p-3 text-xs text-destructive"
                  >
                    Không có dòng hợp lệ nào để tiếp tục. Vui lòng quay lại để sửa tệp dữ liệu.
                  </div>
                ) : problemCount > 0 && !skipInvalidAndDuplicates ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-warning/40 bg-[var(--color-warning-soft)] p-3 text-xs text-warning"
                  >
                    Còn {formatNumber(problemCount)} dòng lỗi hoặc trùng. Vui lòng sửa lại tệp hoặc
                    chọn <strong>&ldquo;Bỏ qua dòng lỗi và dòng trùng&rdquo;</strong> để tiếp tục.
                  </div>
                ) : null}
              </div>
            ) : step === 3 && parseResult ? (
              <div className="space-y-4">
                {/* Summary Rows Matching Screenshot */}
                <div className="divide-y divide-border rounded-xl border border-border bg-card text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <span className="text-muted-foreground">Nguồn</span>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono text-[11px]">
                        {source === "csv" ? "CSV" : "OSM mô phỏng"}
                      </Badge>
                      <span className="font-medium text-foreground">
                        {source === "csv"
                          ? selectedFile?.name
                          : osmRegion
                          ? OSM_MOCK_FIXTURES[osmRegion].regionLabel
                          : "—"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <span className="text-muted-foreground">Sẽ nhập</span>
                    <span className="text-base font-semibold text-primary tabular-nums">
                      {formatNumber(rowsToImport.length)} địa điểm
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <span className="text-muted-foreground">Bỏ qua</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="destructive" className="tabular-nums">
                        {formatNumber(parseResult.errorCount)} dòng lỗi
                      </Badge>
                      <Badge variant="warning" className="tabular-nums">
                        {formatNumber(parseResult.duplicateCount)} dòng trùng
                      </Badge>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <span className="text-muted-foreground">Trạng thái sau khi nhập</span>
                    <PlaceStatusBadge status="draft" />
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-border bg-accent/60 p-3.5 text-xs text-accent-foreground">
                  <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    Địa điểm Nháp chỉ hiển thị trong trang quản trị. Bạn cần duyệt trước khi công
                    khai.
                  </span>
                </div>

                <p className="text-xs text-muted-foreground">
                  Dữ liệu mẫu · Thao tác chỉ minh họa (không giữ sau khi tải lại trang)
                </p>

                {submitError ? (
                  <div
                    role="alert"
                    className="space-y-2 rounded-lg border border-destructive/40 bg-[var(--color-destructive-soft)] p-3 text-xs text-destructive"
                  >
                    <p>{submitError}</p>
                    {storeDriftDetected ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSubmitError(null);
                          setStoreDriftDetected(false);
                          setStep(2);
                        }}
                      >
                        Xem lại danh sách
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Sticky Footer */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-5 py-3.5 sm:px-6">
            {importSuccess !== null ? (
              <div className="flex w-full flex-wrap items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    resetAll();
                    onOpenChange(false);
                  }}
                >
                  Đóng
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    const batchId = importSuccess.batchId;
                    resetAll();
                    onOpenChange(false);
                    onViewImportedBatch(batchId);
                  }}
                >
                  Xem địa điểm vừa nhập
                </Button>
              </div>
            ) : (
              <>
                <div>
                  {step > 1 ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={submitting}
                      onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
                    >
                      Quay lại
                    </Button>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={submitting}
                    onClick={() => handleRequestClose(false)}
                  >
                    Hủy
                  </Button>
                  {step === 1 ? (
                    <Button
                      type="button"
                      disabled={!parseResult || Boolean(fileError)}
                      onClick={() => setStep(2)}
                    >
                      Tiếp tục
                    </Button>
                  ) : step === 2 ? (
                    <Button
                      type="button"
                      disabled={!canProceedToStep3}
                      onClick={goToStep3}
                    >
                      {canProceedToStep3
                        ? `Tiếp tục với ${formatNumber(rowsToImport.length)} dòng hợp lệ`
                        : "Tiếp tục"}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      disabled={submitting || rowsToImport.length === 0 || storeDriftDetected}
                      onClick={handleConfirmImport}
                    >
                      {submitting
                        ? "Đang nhập..."
                        : `Nhập ${formatNumber(rowsToImport.length)} địa điểm vào Nháp`}
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmCancelOpen}
        onOpenChange={setConfirmCancelOpen}
        title="Bỏ tiến trình nhập dữ liệu?"
        description="Dữ liệu bạn đã chọn và kiểm tra sẽ bị xóa. Bạn có chắc muốn đóng hộp thoại?"
        confirmLabel="Bỏ tiến trình"
        cancelLabel="Tiếp tục"
        destructive
        onConfirm={() => {
          setConfirmCancelOpen(false);
          resetAll();
          onOpenChange(false);
        }}
      />
    </>
  );
}
