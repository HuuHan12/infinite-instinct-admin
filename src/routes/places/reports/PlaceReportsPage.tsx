import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Clock,
  Flag,
  MagnifyingGlass,
  WarningCircle,
} from "@phosphor-icons/react";
import { ConfirmDialog } from "@/component/shared/ConfirmDialog";
import { EmptyState } from "@/component/shared/EmptyState";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { Card, CardContent } from "@/component/ui/card";
import { Input } from "@/component/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/component/ui/select";
import { Skeleton } from "@/component/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  getReportStatusBadgeVariant,
  isReportOverdue48h,
  MOCK_REPORTS_REFERENCE_NOW_ISO,
  REPORT_ERROR_TYPE_LABELS,
  REPORT_STATUS_LABELS,
} from "@/mocks/placeReports";
import { PlaceDetailDrawer } from "@/routes/places/components/PlaceDetailDrawer";
import { EditPlaceFromReportDialog } from "@/routes/places/reports/components/EditPlaceFromReportDialog";
import { ReportDetailPane } from "@/routes/places/reports/components/ReportDetailPane";
import { placeReportsService } from "@/services/placeReportsService";
import { placesService } from "@/services/placesService";
import type {
  DismissReasonCategory,
  PlaceReportErrorType,
  PlaceReportItem,
  PlaceReportStatusFilter,
  PlaceReportTimeRange,
} from "@/types/placeReports";
import type {
  PlaceItem,
  PlaceStatus,
  UpdatePlaceDetailsInput,
} from "@/types/places";
import { formatNumber } from "@/utils/format";

const PAGE_SIZE = 5;

const STATUS_FILTER_LABELS: Record<PlaceReportStatusFilter, string> = {
  all: "Tất cả",
  open: "Chưa hoàn tất",
  pending: "Chờ xử lý",
  in_progress: "Đang xử lý",
  resolved: "Đã xử lý",
  dismissed: "Bỏ qua",
};

const TIME_RANGE_LABELS: Record<PlaceReportTimeRange, string> = {
  all: "Tất cả thời gian",
  "24h": "24 giờ qua",
  "7d": "7 ngày qua",
  "30d": "30 ngày qua",
};

function parseInitialStatusFilter(param: string | null): PlaceReportStatusFilter {
  if (
    param === "all" ||
    param === "open" ||
    param === "pending" ||
    param === "in_progress" ||
    param === "resolved" ||
    param === "dismissed"
  ) {
    return param;
  }
  return "pending";
}

function matchesTimeRange(
  submittedAtIso: string,
  range: PlaceReportTimeRange
): boolean {
  if (range === "all") return true;
  const submittedMs = Date.parse(submittedAtIso);
  const refMs = Date.parse(MOCK_REPORTS_REFERENCE_NOW_ISO);
  if (Number.isNaN(submittedMs) || Number.isNaN(refMs)) return true;
  const elapsedHours = (refMs - submittedMs) / 3_600_000;
  if (range === "24h") return elapsedHours <= 24;
  if (range === "7d") return elapsedHours <= 24 * 7;
  return elapsedHours <= 24 * 30;
}

function matchesReportFilters(
  report: PlaceReportItem,
  filters: {
    search: string;
    errorType: "all" | PlaceReportErrorType;
    status: PlaceReportStatusFilter;
    timeRange: PlaceReportTimeRange;
  }
): boolean {
  if (filters.errorType !== "all" && report.errorType !== filters.errorType) {
    return false;
  }
  if (filters.status === "open") {
    if (report.status !== "pending" && report.status !== "in_progress") {
      return false;
    }
  } else if (filters.status !== "all" && report.status !== filters.status) {
    return false;
  }
  if (!matchesTimeRange(report.submittedAtIso, filters.timeRange)) {
    return false;
  }
  const q = filters.search.trim().toLowerCase();
  if (q) {
    const hay = `${report.code} ${report.placeName} ${report.reporterUsername}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

export default function PlaceReportsPage() {
  const [searchParams] = useSearchParams();

  // Data loading states
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [reports, setReports] = React.useState<PlaceReportItem[]>([]);
  const [placesById, setPlacesById] = React.useState<Record<string, PlaceItem>>({});

  // Filters
  const [searchInput, setSearchInput] = React.useState("");
  const [errorTypeFilter, setErrorTypeFilter] = React.useState<
    "all" | PlaceReportErrorType
  >("all");
  const [statusFilter, setStatusFilter] = React.useState<PlaceReportStatusFilter>(
    () => parseInitialStatusFilter(searchParams.get("status"))
  );
  const [timeRangeFilter, setTimeRangeFilter] =
    React.useState<PlaceReportTimeRange>("7d");
  const [page, setPage] = React.useState(1);

  // Selection & mobile navigation
  const [selectedReportId, setSelectedReportId] = React.useState<string | null>(
    null
  );
  const [mobileView, setMobileView] = React.useState<"list" | "detail">("list");
  const [filterMismatchNotice, setFilterMismatchNotice] = React.useState<
    string | null
  >(null);

  // Detail working state & unsaved guard
  const [noteDraftById, setNoteDraftById] = React.useState<Record<string, string>>({});
  const [pendingNavAction, setPendingNavAction] = React.useState<
    (() => void) | null
  >(null);
  const [actionInFlight, setActionInFlight] = React.useState(false);

  // Modals / Drawers
  const [editPlaceOpen, setEditPlaceOpen] = React.useState(false);
  const [drawerPlace, setDrawerPlace] = React.useState<PlaceItem | null>(null);
  const [updatingPlaceId, setUpdatingPlaceId] = React.useState<string | null>(
    null
  );

  const loadInitialData = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [reportsList, placesList] = await Promise.all([
        placeReportsService.getReports("normal"),
        placesService.getPlaces("normal"),
      ]);
      const map: Record<string, PlaceItem> = {};
      for (const p of placesList) {
        map[p.id] = p;
      }
      setReports(reportsList);
      setPlacesById(map);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Không thể tải danh sách báo cáo thông tin sai."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      placeReportsService.getReports("normal"),
      placesService.getPlaces("normal"),
    ])
      .then(([reportsList, placesList]) => {
        if (!active) return;
        const map: Record<string, PlaceItem> = {};
        for (const p of placesList) {
          map[p.id] = p;
        }
        setReports(reportsList);
        setPlacesById(map);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách báo cáo thông tin sai."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Derived counts & filtered list
  const pendingCount = React.useMemo(
    () => reports.filter((r) => r.status === "pending").length,
    [reports]
  );

  const filteredReports = React.useMemo(
    () =>
      reports.filter((r) =>
        matchesReportFilters(r, {
          search: searchInput,
          errorType: errorTypeFilter,
          status: statusFilter,
          timeRange: timeRangeFilter,
        })
      ),
    [reports, searchInput, errorTypeFilter, statusFilter, timeRangeFilter]
  );

  const totalPages = Math.max(1, Math.ceil(filteredReports.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedReports = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredReports.slice(start, start + PAGE_SIZE);
  }, [filteredReports, safePage]);

  const activeSelectedReport = React.useMemo(() => {
    if (filteredReports.length === 0) return null;
    if (selectedReportId) {
      const found = filteredReports.find((r) => r.id === selectedReportId);
      if (found) return found;
    }
    return filteredReports[0];
  }, [filteredReports, selectedReportId]);

  const activeReportId = activeSelectedReport?.id ?? null;
  const internalNoteDraft = activeSelectedReport
    ? (noteDraftById[activeSelectedReport.id] ?? activeSelectedReport.internalNote)
    : "";

  const setInternalNoteDraftForActive = (val: string) => {
    if (!activeSelectedReport) return;
    setNoteDraftById((prev) => ({ ...prev, [activeSelectedReport.id]: val }));
  };

  const clearDraftForReport = (reportId: string) => {
    setNoteDraftById((prev) => {
      if (!(reportId in prev)) return prev;
      const next = { ...prev };
      delete next[reportId];
      return next;
    });
  };

  const hasUnsavedNote = Boolean(
    activeSelectedReport &&
      activeSelectedReport.status !== "resolved" &&
      activeSelectedReport.status !== "dismissed" &&
      noteDraftById[activeSelectedReport.id] !== undefined &&
      noteDraftById[activeSelectedReport.id] !== activeSelectedReport.internalNote
  );

  React.useEffect(() => {
    if (!hasUnsavedNote) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedNote]);

  const guardUnsavedAndRun = (action: () => void) => {
    if (hasUnsavedNote) {
      setPendingNavAction(() => action);
      return;
    }
    action();
  };

  const handleSelectReport = (reportId: string) => {
    if (reportId === activeReportId) {
      setMobileView("detail");
      return;
    }
    guardUnsavedAndRun(() => {
      setFilterMismatchNotice(null);
      setSelectedReportId(reportId);
      setMobileView("detail");
    });
  };

  const handleFilterChange = (updater: () => void) => {
    guardUnsavedAndRun(() => {
      setFilterMismatchNotice(null);
      updater();
      setPage(1);
    });
  };

  const handleClearFilters = () => {
    handleFilterChange(() => {
      setSearchInput("");
      setErrorTypeFilter("all");
      setStatusFilter("all");
      setTimeRangeFilter("all");
    });
  };

  const hasActiveFilter =
    searchInput.trim() !== "" ||
    errorTypeFilter !== "all" ||
    statusFilter !== "all" ||
    timeRangeFilter !== "all";

  const applyUpdatedReport = (updated: PlaceReportItem) => {
    const nextReports = reports.map((r) => (r.id === updated.id ? updated : r));
    setReports(nextReports);

    const stillMatches = matchesReportFilters(updated, {
      search: searchInput,
      errorType: errorTypeFilter,
      status: statusFilter,
      timeRange: timeRangeFilter,
    });

    if (!stillMatches) {
      const nextFiltered = nextReports.filter((r) =>
        matchesReportFilters(r, {
          search: searchInput,
          errorType: errorTypeFilter,
          status: statusFilter,
          timeRange: timeRangeFilter,
        })
      );
      setFilterMismatchNotice(
        `Báo cáo ${updated.code} đã chuyển sang "${
          REPORT_STATUS_LABELS[updated.status]
        }" và không còn khớp bộ lọc "${STATUS_FILTER_LABELS[statusFilter]}".`
      );
      setSelectedReportId(nextFiltered[0]?.id ?? null);
      if (nextFiltered.length === 0) {
        setMobileView("list");
      }
    } else {
      setFilterMismatchNotice(null);
      setSelectedReportId(updated.id);
    }
  };

  const handleStartProcessing = async (reportId: string) => {
    if (actionInFlight) return;
    setActionInFlight(true);
    try {
      const updated = await placeReportsService.startProcessing(reportId);
      applyUpdatedReport(updated);
      toast.success(`Đã tiếp nhận xử lý báo cáo ${updated.code}.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Không thể tiếp nhận báo cáo."
      );
    } finally {
      setActionInFlight(false);
    }
  };

  const handleResolveReport = async (reportId: string, reason: string) => {
    if (actionInFlight) return;
    setActionInFlight(true);
    try {
      const updated = await placeReportsService.resolveReport(reportId, {
        note: internalNoteDraft,
        reason,
      });
      clearDraftForReport(reportId);
      applyUpdatedReport(updated);
      toast.success(`Đã đánh dấu hoàn tất báo cáo ${updated.code}.`);
    } finally {
      setActionInFlight(false);
    }
  };

  const handleDismissReport = async (
    reportId: string,
    params: {
      category: DismissReasonCategory;
      duplicateOfCode?: string;
      note: string;
      notifyReporter: boolean;
    }
  ) => {
    if (actionInFlight) return;
    setActionInFlight(true);
    try {
      const updated = await placeReportsService.dismissReport(reportId, params);
      clearDraftForReport(reportId);
      applyUpdatedReport(updated);
      toast.success(
        params.notifyReporter
          ? `Đã bỏ qua báo cáo ${updated.code} và tạo thông báo mô phỏng cho người báo cáo.`
          : `Đã bỏ qua báo cáo ${updated.code}.`
      );
    } finally {
      setActionInFlight(false);
    }
  };

  const handleSavePlaceFromReport = async (
    input: UpdatePlaceDetailsInput,
    summaryNote: string
  ) => {
    if (!activeSelectedReport) return;
    setActionInFlight(true);
    try {
      const updatedPlace = await placesService.updatePlaceDetails(
        activeSelectedReport.placeId,
        input,
        { sourceReportCode: activeSelectedReport.code }
      );
      setPlacesById((prev) => ({ ...prev, [updatedPlace.id]: updatedPlace }));
      if (drawerPlace?.id === updatedPlace.id) {
        setDrawerPlace(updatedPlace);
      }
      const updatedReport = await placeReportsService.recordPlaceEdit(
        activeSelectedReport.id,
        summaryNote
      );
      applyUpdatedReport(updatedReport);
      toast.success(
        `Đã cập nhật "${updatedPlace.name}" (lưu kèm mã ${activeSelectedReport.code}). Hãy xác nhận hoàn tất báo cáo nếu đã xong.`
      );
    } finally {
      setActionInFlight(false);
    }
  };

  const handleOpenPlaceDrawer = async (placeId: string) => {
    const cached = placesById[placeId];
    if (cached) {
      setDrawerPlace(cached);
      return;
    }
    try {
      const fetched = await placesService.getPlaceById(placeId);
      setPlacesById((prev) => ({ ...prev, [fetched.id]: fetched }));
      setDrawerPlace(fetched);
    } catch {
      toast.error("Không tìm thấy thông tin địa điểm liên quan.");
    }
  };

  const handleDrawerUpdateDetails = async (
    placeId: string,
    input: UpdatePlaceDetailsInput
  ) => {
    setUpdatingPlaceId(placeId);
    try {
      const updated = await placesService.updatePlaceDetails(placeId, input);
      setPlacesById((prev) => ({ ...prev, [updated.id]: updated }));
      setDrawerPlace(updated);
      toast.success(`Đã cập nhật "${updated.name}".`);
    } finally {
      setUpdatingPlaceId(null);
    }
  };

  const handleDrawerChangeStatus = async (
    placeId: string,
    nextStatus: PlaceStatus,
    reason?: string
  ) => {
    setUpdatingPlaceId(placeId);
    try {
      const updated = await placesService.updatePlaceStatus(
        placeId,
        nextStatus,
        reason
      );
      setPlacesById((prev) => ({ ...prev, [updated.id]: updated }));
      setDrawerPlace(updated);
      toast.success(`Đã đổi trạng thái "${updated.name}".`);
    } finally {
      setUpdatingPlaceId(null);
    }
  };

  const handleDrawerMarkChecked = async (placeId: string) => {
    setUpdatingPlaceId(placeId);
    try {
      const updated = await placesService.markPlaceChecked(placeId);
      setPlacesById((prev) => ({ ...prev, [updated.id]: updated }));
      setDrawerPlace(updated);
      toast.success(`Đã đánh dấu kiểm tra "${updated.name}".`);
    } finally {
      setUpdatingPlaceId(null);
    }
  };

  const startIdx = filteredReports.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(safePage * PAGE_SIZE, filteredReports.length);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-[28px] font-semibold leading-[1.3] text-foreground">
          Báo cáo thông tin sai
        </h1>
        <p className="text-sm text-muted-foreground tabular-nums">
          <span>{formatNumber(pendingCount)} báo cáo chờ xử lý</span>
          <span className="mx-1.5">·</span>
          <span className="font-medium text-primary">Dữ liệu mẫu</span>
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center">
        <div className="relative flex-1 lg:max-w-xs">
          <MagnifyingGlass
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Tìm báo cáo"
            value={searchInput}
            onChange={(e) =>
              handleFilterChange(() => setSearchInput(e.target.value))
            }
            placeholder="Tìm theo địa điểm, người báo cáo, mã..."
            className="pl-9"
          />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:items-center">
          <Select
            value={errorTypeFilter}
            onValueChange={(v) =>
              handleFilterChange(() =>
                setErrorTypeFilter(v as "all" | PlaceReportErrorType)
              )
            }
          >
            <SelectTrigger aria-label="Lọc loại lỗi" className="w-full lg:w-[170px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Loại lỗi: Tất cả</SelectItem>
              <SelectItem value="wrong_hours">Sai giờ mở cửa</SelectItem>
              <SelectItem value="wrong_location">Sai vị trí</SelectItem>
              <SelectItem value="wrong_price">Sai giá vé</SelectItem>
              <SelectItem value="closed">Đã đóng cửa</SelectItem>
              <SelectItem value="other">Thông tin khác</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(v) =>
              handleFilterChange(() =>
                setStatusFilter(v as PlaceReportStatusFilter)
              )
            }
          >
            <SelectTrigger aria-label="Lọc trạng thái" className="w-full lg:w-[190px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Trạng thái: Tất cả</SelectItem>
              <SelectItem value="open">Chưa hoàn tất (Chờ + Đang)</SelectItem>
              <SelectItem value="pending">Trạng thái: Chờ xử lý</SelectItem>
              <SelectItem value="in_progress">Trạng thái: Đang xử lý</SelectItem>
              <SelectItem value="resolved">Trạng thái: Đã xử lý</SelectItem>
              <SelectItem value="dismissed">Trạng thái: Bỏ qua</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={timeRangeFilter}
            onValueChange={(v) =>
              handleFilterChange(() =>
                setTimeRangeFilter(v as PlaceReportTimeRange)
              )
            }
          >
            <SelectTrigger aria-label="Lọc thời gian" className="w-full lg:w-[170px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{TIME_RANGE_LABELS.all}</SelectItem>
              <SelectItem value="24h">Thời gian: 24 giờ qua</SelectItem>
              <SelectItem value="7d">Thời gian: 7 ngày qua</SelectItem>
              <SelectItem value="30d">Thời gian: 30 ngày qua</SelectItem>
            </SelectContent>
          </Select>

          {hasActiveFilter ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              className="justify-start text-primary hover:text-primary"
            >
              Xóa lọc
            </Button>
          ) : null}
        </div>
      </div>

      {filterMismatchNotice ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/5 px-4 py-2.5 text-xs text-foreground"
        >
          <span>{filterMismatchNotice}</span>
          <button
            type="button"
            className="cursor-pointer font-medium text-primary hover:underline"
            onClick={() => setFilterMismatchNotice(null)}
          >
            Đã hiểu
          </button>
        </div>
      ) : null}

      {/* Main Content */}
      {loading ? (
        <div className="grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
          <Skeleton className="h-[460px] rounded-xl" />
          <Skeleton className="h-[460px] rounded-xl" />
        </div>
      ) : loadError ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title="Không thể tải danh sách báo cáo"
              description={loadError}
              icon={<WarningCircle size={24} className="text-destructive" />}
              actionLabel="Thử lại"
              onAction={() => void loadInitialData()}
            />
          </CardContent>
        </Card>
      ) : reports.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title="Chưa có báo cáo thông tin sai nào"
              description="Khi cộng đồng gửi phản hồi sai lệch về địa điểm, danh sách sẽ hiển thị tại đây."
              icon={<Flag size={24} />}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
          {/* Left Master List */}
          <Card
            className={cn(
              "overflow-hidden",
              mobileView === "detail" && "hidden lg:block"
            )}
          >
            {filteredReports.length === 0 ? (
              <CardContent className="p-6">
                <EmptyState
                  title="Không tìm thấy báo cáo phù hợp"
                  description="Thử thay đổi từ khóa tìm kiếm hoặc nới lỏng bộ lọc trạng thái/thời gian."
                  icon={<MagnifyingGlass size={22} />}
                  actionLabel={hasActiveFilter ? "Xóa lọc" : undefined}
                  onAction={hasActiveFilter ? handleClearFilters : undefined}
                />
              </CardContent>
            ) : (
              <>
                <ul
                  aria-label="Danh sách báo cáo thông tin sai"
                  className="divide-y divide-border"
                >
                  {paginatedReports.map((report) => {
                    const isSelected = report.id === activeSelectedReport?.id;
                    const overdue = isReportOverdue48h(report);
                    return (
                      <li key={report.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectReport(report.id)}
                          aria-current={isSelected ? "true" : undefined}
                          className={cn(
                            "w-full cursor-pointer px-4 py-3.5 text-left transition-colors",
                            isSelected
                              ? "border-l-[3px] border-l-primary bg-primary/[0.04]"
                              : "hover:bg-muted/40"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant="outline" className="text-[11px]">
                                {REPORT_ERROR_TYPE_LABELS[report.errorType]}
                              </Badge>
                              {overdue ? (
                                <Badge variant="warning" className="gap-1 text-[11px]">
                                  <Clock size={11} aria-hidden="true" />
                                  <span>Quá 48 giờ</span>
                                </Badge>
                              ) : null}
                            </div>
                            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                              {report.submittedDisplayLabel}
                            </span>
                          </div>

                          <p className="mt-1.5 truncate text-sm font-semibold text-foreground">
                            {report.placeName}
                          </p>

                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            <span className="truncate text-xs text-muted-foreground">
                              {report.reporterUsername} · {report.code}
                            </span>
                            <Badge
                              variant={getReportStatusBadgeVariant(report.status)}
                              className="shrink-0 text-[11px]"
                            >
                              • {REPORT_STATUS_LABELS[report.status]}
                            </Badge>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                {/* Pagination */}
                <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
                  <span className="tabular-nums">
                    {startIdx}–{endIdx} / {filteredReports.length}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      disabled={safePage <= 1}
                      aria-label="Trang trước"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      ‹
                    </Button>
                    {Array.from({ length: totalPages }).map((_, i) => {
                      const pageNum = i + 1;
                      return (
                        <Button
                          key={pageNum}
                          type="button"
                          variant={pageNum === safePage ? "default" : "ghost"}
                          size="sm"
                          className="h-7 w-7 p-0 tabular-nums"
                          aria-label={`Trang ${pageNum}`}
                          aria-current={pageNum === safePage ? "page" : undefined}
                          onClick={() => setPage(pageNum)}
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      disabled={safePage >= totalPages}
                      aria-label="Trang sau"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      ›
                    </Button>
                  </div>
                </div>
              </>
            )}
          </Card>

          {/* Right Detail Pane */}
          <div
            className={cn(
              "min-w-0",
              mobileView === "list" && "hidden lg:block"
            )}
          >
            {activeSelectedReport ? (
              <ReportDetailPane
                report={activeSelectedReport}
                allReports={reports}
                place={placesById[activeSelectedReport.placeId] ?? null}
                internalNoteDraft={internalNoteDraft}
                onInternalNoteChange={setInternalNoteDraftForActive}
                actionInFlight={actionInFlight}
                onBackMobile={() =>
                  guardUnsavedAndRun(() => setMobileView("list"))
                }
                onOpenPlaceDrawer={(id) => void handleOpenPlaceDrawer(id)}
                onOpenEditPlace={() => setEditPlaceOpen(true)}
                onStartProcessing={handleStartProcessing}
                onResolveReport={handleResolveReport}
                onDismissReport={handleDismissReport}
              />
            ) : (
              <Card>
                <CardContent className="p-8">
                  <EmptyState
                    title="Chưa có báo cáo nào được chọn"
                    description="Không có báo cáo nào khớp với bộ lọc hiện tại. Hãy thay đổi bộ lọc để xem báo cáo."
                    icon={<Flag size={22} />}
                  />
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Edit Place Modal from Report */}
      {activeSelectedReport ? (
        <EditPlaceFromReportDialog
          open={editPlaceOpen}
          onOpenChange={setEditPlaceOpen}
          place={placesById[activeSelectedReport.placeId] ?? null}
          report={activeSelectedReport}
          isSaving={actionInFlight}
          onSave={handleSavePlaceFromReport}
        />
      ) : null}

      {/* Reused PlaceDetailDrawer */}
      <PlaceDetailDrawer
        key={drawerPlace?.id ?? "none"}
        place={drawerPlace}
        onClose={() => setDrawerPlace(null)}
        onUpdateDetails={handleDrawerUpdateDetails}
        onChangeStatus={handleDrawerChangeStatus}
        onMarkChecked={handleDrawerMarkChecked}
        updatingId={updatingPlaceId}
      />

      {/* Unsaved note guard */}
      <ConfirmDialog
        open={Boolean(pendingNavAction)}
        onOpenChange={(open) => !open && setPendingNavAction(null)}
        title="Bạn có ghi chú xử lý chưa lưu"
        description="Nếu chuyển sang báo cáo khác hoặc quay lại danh sách, ghi chú nội bộ bạn vừa nhập sẽ bị mất."
        confirmLabel="Bỏ ghi chú & tiếp tục"
        cancelLabel="Ở lại"
        destructive
        onConfirm={() => {
          if (activeSelectedReport) {
            clearDraftForReport(activeSelectedReport.id);
          }
          const act = pendingNavAction;
          setPendingNavAction(null);
          act?.();
        }}
      />
    </div>
  );
}
