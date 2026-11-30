import { usePageWriteAccess } from "@/hooks/usePageWriteAccess";
import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowsClockwise,
  CaretLeft,
  CaretRight,
  Check,
  DotsThree,
  Eye,
  MagnifyingGlass,
  MapPin,
  Plus,
  UploadSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import { EmptyState } from "@/component/shared/EmptyState";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { Card } from "@/component/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/component/ui/dropdown-menu";
import { Input } from "@/component/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/component/ui/select";
import { Skeleton } from "@/component/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/component/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/component/ui/tooltip";
import { cn } from "@/lib/utils";
import { getPlaceCheckInfo, PLACE_STATUS_TRANSITIONS } from "@/mocks/places";
import { AddPlaceDialog } from "@/routes/places/components/AddPlaceDialog";
import { ImportPlacesDialog } from "@/routes/places/components/ImportPlacesDialog";
import { PlaceDetailDrawer } from "@/routes/places/components/PlaceDetailDrawer";
import { PlaceStatusBadge } from "@/routes/places/components/PlaceStatusBadge";
import { PlaceThumbnail } from "@/routes/places/components/PlaceThumbnail";
import { placesService, type BatchImportPlaceInput } from "@/services/placesService";
import type {
  CreatePlaceInput,
  PlaceCategory,
  PlaceItem,
  PlacesScenario,
  PlaceStatus,
  UpdatePlaceDetailsInput,
} from "@/types/places";
import { formatNumber } from "@/utils/format";

type StatusTabValue = "all" | PlaceStatus;

const CATEGORIES: PlaceCategory[] = [
  "Chợ & mua sắm",
  "Danh lam",
  "Di sản",
  "Khu vui chơi",
  "Ẩm thực",
  "Bãi biển",
];

export default function PlacesPage() {
  const canWrite = usePageWriteAccess("/admin/places");
  const [searchParams] = useSearchParams();
  const initialOverdue = searchParams.get("filter") === "stale-90d";

  const [scenario, setScenario] = React.useState<PlacesScenario>("normal");
  const [places, setPlaces] = React.useState<PlaceItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // Filters (Status Tab & Dropdown share statusFilter state)
  const [statusFilter, setStatusFilter] = React.useState<StatusTabValue>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [provinceFilter, setProvinceFilter] = React.useState("all");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [overdueOnly, setOverdueOnly] = React.useState(initialOverdue);
  const [batchFilter, setBatchFilter] = React.useState<string | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(8);

  // Modals & Drawer
  const [selectedPlaceId, setSelectedPlaceId] = React.useState<string | null>(null);
  const drawerTriggerRef = React.useRef<HTMLElement | null>(null);
  const [addOpen, setAddOpen] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const loadSeqRef = React.useRef(0);
  const loadingInFlightRef = React.useRef(false);

  const openPlaceDrawer = (placeId: string, triggerEl?: HTMLElement | null) => {
    drawerTriggerRef.current = triggerEl ?? (document.activeElement as HTMLElement | null);
    setSelectedPlaceId(placeId);
  };

  const closePlaceDrawer = () => {
    setSelectedPlaceId(null);
    const trigger = drawerTriggerRef.current;
    if (trigger) {
      window.requestAnimationFrame(() => trigger.focus());
    }
  };

  const loadPlaces = React.useCallback((targetScenario: PlacesScenario) => {
    if (loadingInFlightRef.current) return Promise.resolve();
    const seq = ++loadSeqRef.current;
    loadingInFlightRef.current = true;
    setLoading(true);
    setErrorMsg(null);

    return placesService
      .getPlaces(targetScenario)
      .then((res) => {
        if (seq !== loadSeqRef.current) return;
        setPlaces(res);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (seq !== loadSeqRef.current) return;
        const msg =
          err instanceof Error
            ? err.message
            : "Lỗi tải dữ liệu đang được mô phỏng để kiểm tra giao diện.";
        setErrorMsg(msg);
        toast.error("Tải dữ liệu thất bại (lỗi mô phỏng)", {
          id: "places-load-error",
        });
      })
      .finally(() => {
        if (seq === loadSeqRef.current) {
          loadingInFlightRef.current = false;
          setLoading(false);
        }
      });
  }, []);

  React.useEffect(() => {
    let active = true;
    const seq = ++loadSeqRef.current;
    loadingInFlightRef.current = true;

    placesService
      .getPlaces(scenario)
      .then((res) => {
        if (!active || seq !== loadSeqRef.current) return;
        setPlaces(res);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active || seq !== loadSeqRef.current) return;
        const msg =
          err instanceof Error
            ? err.message
            : "Lỗi tải dữ liệu đang được mô phỏng để kiểm tra giao diện.";
        setErrorMsg(msg);
        toast.error("Tải dữ liệu thất bại (lỗi mô phỏng)", {
          id: "places-load-error",
        });
      })
      .finally(() => {
        if (seq === loadSeqRef.current) {
          loadingInFlightRef.current = false;
        }
        if (active && seq === loadSeqRef.current) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [scenario]);

  // Derived counts from the single source array
  const statusCounts = React.useMemo(() => {
    const counts: Record<StatusTabValue, number> = {
      all: places.length,
      draft: 0,
      review: 0,
      published: 0,
      hidden: 0,
    };
    for (const p of places) {
      counts[p.status] += 1;
    }
    return counts;
  }, [places]);

  const overdueCount = React.useMemo(
    () => places.filter((p) => getPlaceCheckInfo(p.lastCheckedAt).isOverdue90).length,
    [places]
  );

  const provinces = React.useMemo(() => {
    return Array.from(new Set(places.map((p) => p.province))).sort((a, b) =>
      a.localeCompare(b, "vi")
    );
  }, [places]);

  const hasActiveFilters =
    statusFilter !== "all" ||
    searchQuery.trim() !== "" ||
    provinceFilter !== "all" ||
    categoryFilter !== "all" ||
    overdueOnly ||
    batchFilter !== null;

  const filteredPlaces = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return places.filter((p) => {
      if (batchFilter && p.importBatchId !== batchFilter) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (provinceFilter !== "all" && p.province !== provinceFilter) return false;
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (overdueOnly && !getPlaceCheckInfo(p.lastCheckedAt).isOverdue90) return false;
      if (q) {
        const hay = `${p.name} ${p.address} ${p.location} ${p.province}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [places, batchFilter, statusFilter, provinceFilter, categoryFilter, overdueOnly, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredPlaces.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedPlaces = React.useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredPlaces.slice(start, start + pageSize);
  }, [filteredPlaces, safePage, pageSize]);

  const startIndex = filteredPlaces.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, filteredPlaces.length);

  const selectedPlace = React.useMemo(
    () => places.find((p) => p.id === selectedPlaceId) ?? null,
    [places, selectedPlaceId]
  );

  // Filter helpers that always reset to page 1
  const handleStatusChange = (next: StatusTabValue) => {
    setStatusFilter(next);
    setCurrentPage(1);
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1);
  };

  const handleProvinceChange = (val: string) => {
    setProvinceFilter(val);
    setCurrentPage(1);
  };

  const handleCategoryChange = (val: string) => {
    setCategoryFilter(val);
    setCurrentPage(1);
  };

  const handleToggleOverdue = () => {
    setOverdueOnly((prev) => !prev);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setStatusFilter("all");
    setSearchQuery("");
    setProvinceFilter("all");
    setCategoryFilter("all");
    setOverdueOnly(false);
    setBatchFilter(null);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (val: string) => {
    setPageSize(Number(val));
    setCurrentPage(1);
  };

  const handleScenarioChange = (next: PlacesScenario) => {
    if (next === scenario) return;
    setLoading(true);
    setErrorMsg(null);
    setCurrentPage(1);
    setScenario(next);
  };

  const handleCreatePlace = async (input: CreatePlaceInput) => {
    if (!canWrite) throw new Error("Vai trò hiện tại chỉ có quyền xem địa điểm.");
    const created = await placesService.createPlace(input);
    setPlaces((prev) => [created, ...prev]);
    setCurrentPage(1);
    toast.success(`Đã thêm "${created.name}" ở trạng thái Nháp (lưu trong phiên).`);
  };

  const handleStatusTransition = async (
    placeId: string,
    nextStatus: PlaceStatus,
    reason?: string
  ) => {
    if (!canWrite) throw new Error("Vai trò hiện tại chỉ có quyền xem địa điểm.");
    setUpdatingId(placeId);
    try {
      const updated = await placesService.updatePlaceStatus(placeId, nextStatus, reason);
      setPlaces((prev) => prev.map((p) => (p.id === placeId ? updated : p)));
      toast.success(`Đã cập nhật trạng thái "${updated.name}".`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleUpdateDetails = async (placeId: string, input: UpdatePlaceDetailsInput) => {
    if (!canWrite) throw new Error("Vai trò hiện tại chỉ có quyền xem địa điểm.");
    setUpdatingId(placeId);
    try {
      const updated = await placesService.updatePlaceDetails(placeId, input);
      setPlaces((prev) => prev.map((p) => (p.id === placeId ? updated : p)));
      toast.success(`Đã lưu thông tin "${updated.name}" (chỉ lưu trong phiên).`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMarkChecked = async (placeId: string) => {
    if (!canWrite) throw new Error("Vai trò hiện tại chỉ có quyền xem địa điểm.");
    setUpdatingId(placeId);
    try {
      const updated = await placesService.markPlaceChecked(placeId);
      setPlaces((prev) => prev.map((p) => (p.id === placeId ? updated : p)));
      toast.success(`Đã đánh dấu đã kiểm tra "${updated.name}".`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleBatchImport = async (
    items: BatchImportPlaceInput[],
    sourceLabel: string,
    confirmationToken: string
  ) => {
    if (!canWrite) throw new Error("Vai trò hiện tại chỉ có quyền xem địa điểm.");
    const result = await placesService.importPlacesBatch(
      items,
      sourceLabel,
      confirmationToken
    );
    setPlaces((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const newOnes = result.items.filter((p) => !existingIds.has(p.id));
      return [...newOnes, ...prev];
    });
    setCurrentPage(1);
    toast.success(
      `Đã nhập ${result.items.length} địa điểm vào trạng thái Nháp (lưu trong phiên).`
    );
    return result;
  };

  const handleViewImportedBatch = (batchId: string) => {
    setBatchFilter(batchId);
    setStatusFilter("draft");
    setSearchQuery("");
    setProvinceFilter("all");
    setCategoryFilter("all");
    setOverdueOnly(false);
    setCurrentPage(1);
  };

  const STATUS_TABS: Array<{ value: StatusTabValue; label: string }> = [
    { value: "all", label: "Tất cả" },
    { value: "draft", label: "Nháp" },
    { value: "review", label: "Chờ duyệt" },
    { value: "published", label: "Đang hiển thị" },
    { value: "hidden", label: "Ngừng hiển thị" },
  ];

  return (
    <div className="min-w-0 space-y-5">
      {!canWrite && <p role="status" className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">Chế độ chỉ xem: anh có thể tra cứu và lọc dữ liệu; thao tác cập nhật không khả dụng với vai trò này.</p>}
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-[28px] font-semibold leading-[1.3] text-foreground">
            Địa điểm
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="tabular-nums">{formatNumber(places.length)} địa điểm</span>
            <span aria-hidden="true">·</span>
            <Badge variant="default" className="rounded-md font-medium">
              Dữ liệu mẫu
            </Badge>
            <span className="text-xs">(Thay đổi chỉ lưu trong phiên)</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={scenario}
            onValueChange={(v) => handleScenarioChange(v as PlacesScenario)}
          >
            <SelectTrigger
              className="h-10 w-36 text-xs"
              aria-label="Chọn kịch bản dữ liệu địa điểm"
            >
              <SelectValue placeholder="Kịch bản" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="normal">Dữ liệu chuẩn</SelectItem>
              <SelectItem value="empty">Kịch bản trống</SelectItem>
              <SelectItem value="error">Kịch bản lỗi</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => void loadPlaces(scenario)}
            className="min-h-10"
          >
            <ArrowsClockwise
              size={16}
              className={loading ? "animate-spin" : undefined}
              aria-hidden="true"
            />
            <span>Làm mới</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={!canWrite} onClick={() => setImportOpen(true)}
            className="min-h-10"
          >
            <UploadSimple size={16} aria-hidden="true" />
            <span>Nhập dữ liệu</span>
          </Button>

          <Button
            type="button"
            disabled={!canWrite} onClick={() => setAddOpen(true)}
            className="min-h-10"
          >
            <Plus size={16} weight="bold" aria-hidden="true" />
            <span>Thêm địa điểm</span>
          </Button>
        </div>
      </div>

      {/* Main Card: Tabs + Filter Toolbar + Error / Table + Pagination */}
      <Card className="min-w-0 max-w-full overflow-hidden">
          {/* Status Tabs */}
          <div
            role="tablist"
            aria-label="Lọc theo trạng thái địa điểm"
            className="flex flex-wrap items-center gap-x-1 gap-y-2 border-b border-border px-4 pt-3 sm:px-5"
          >
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleStatusChange(tab.value)}
                  className={cn(
                    "inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 pb-3 pt-1.5 text-sm transition-colors",
                    active
                      ? "border-primary font-semibold text-primary"
                      : "border-transparent font-normal text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-xs tabular-nums",
                      active ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
                    )}
                  >
                    {formatNumber(statusCounts[tab.value])}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Filter Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5 border-b border-border bg-card p-4 sm:px-5">
            <div className="relative min-w-0 flex-[1_1_100%] sm:flex-[1_1_240px]">
              <MagnifyingGlass
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Tìm theo tên, địa chỉ..."
                aria-label="Tìm địa điểm theo tên hoặc địa chỉ"
                className="pl-9"
              />
            </div>

            <Select value={provinceFilter} onValueChange={handleProvinceChange}>
              <SelectTrigger className="w-full sm:w-44" aria-label="Lọc theo tỉnh thành">
                <SelectValue placeholder="Tỉnh/thành" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả tỉnh/thành</SelectItem>
                {provinces.map((prov) => (
                  <SelectItem key={prov} value={prov}>
                    {prov}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={categoryFilter} onValueChange={handleCategoryChange}>
              <SelectTrigger className="w-full sm:w-44" aria-label="Lọc theo loại địa điểm">
                <SelectValue placeholder="Loại địa điểm" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả loại</SelectItem>
                {CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Synced Status Dropdown */}
            <Select
              value={statusFilter}
              onValueChange={(v) => handleStatusChange(v as StatusTabValue)}
            >
              <SelectTrigger className="w-full sm:w-44" aria-label="Lọc theo trạng thái">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                <SelectItem value="draft">Nháp</SelectItem>
                <SelectItem value="review">Chờ duyệt</SelectItem>
                <SelectItem value="published">Đang hiển thị</SelectItem>
                <SelectItem value="hidden">Ngừng hiển thị</SelectItem>
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant={overdueOnly ? "default" : "outline"}
              aria-pressed={overdueOnly}
              onClick={handleToggleOverdue}
              className="min-h-10 gap-1.5"
            >
              {overdueOnly ? <Check size={15} weight="bold" aria-hidden="true" /> : null}
              <span className="tabular-nums">
                Quá 90 ngày chưa kiểm tra ({overdueCount})
              </span>
            </Button>

            {batchFilter ? (
              <Badge variant="default" className="gap-1.5 py-1">
                <span>Đợt nhập: {batchFilter}</span>
                <button
                  type="button"
                  onClick={() => {
                    setBatchFilter(null);
                    setCurrentPage(1);
                  }}
                  aria-label="Xóa lọc đợt nhập"
                  className="cursor-pointer rounded px-1 hover:bg-primary/20"
                >
                  ×
                </button>
              </Badge>
            ) : null}

            {hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                onClick={handleClearFilters}
                className="min-h-10 text-primary hover:text-primary"
              >
                Xóa lọc
              </Button>
            ) : null}
          </div>

          {/* Refresh-error banner when previous data exists */}
          {errorMsg && places.length > 0 ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 border-b border-warning/30 bg-warning/10 px-4 py-3 text-sm sm:px-5"
            >
              <div className="flex items-start gap-2.5">
                <WarningCircle
                  size={18}
                  weight="fill"
                  className="mt-0.5 shrink-0 text-warning"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-foreground">
                    Chưa cập nhật được — đang hiển thị dữ liệu lần tải trước
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {errorMsg} · Mã yêu cầu minh họa: req_demo_places_01
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {scenario === "error" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleScenarioChange("normal")}
                  >
                    Về dữ liệu chuẩn
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  disabled={loading}
                  onClick={() => void loadPlaces(scenario)}
                >
                  {loading ? "Đang thử lại..." : "Thử lại"}
                </Button>
              </div>
            </div>
          ) : null}

          {/* Loading Skeleton / Initial Load Error / Empty / No Results / Table */}
          {loading && places.length === 0 ? (
            <div className="space-y-3 p-5" aria-busy="true" aria-label="Đang tải danh sách địa điểm">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : errorMsg && places.length === 0 ? (
            <div>
              <div
                role="alert"
                className="flex flex-col items-center justify-center px-6 py-12 text-center"
              >
                <div
                  className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive"
                  aria-hidden="true"
                >
                  <WarningCircle size={24} weight="fill" />
                </div>
                <h3 className="text-base font-semibold text-foreground">
                  Không tải được danh sách địa điểm
                </h3>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                  Lỗi tải dữ liệu đang được mô phỏng để kiểm tra giao diện. ({errorMsg})
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <Button
                    type="button"
                    disabled={loading}
                    onClick={() => void loadPlaces(scenario)}
                  >
                    {loading ? "Đang thử lại..." : "Thử lại"}
                  </Button>
                  {scenario === "error" ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleScenarioChange("normal")}
                    >
                      Về dữ liệu chuẩn
                    </Button>
                  ) : null}
                </div>
                <p className="mt-3 text-xs text-muted-foreground tabular-nums">
                  Mã yêu cầu minh họa: req_demo_places_01
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm text-muted-foreground sm:px-5">
                <span className="tabular-nums">— / — địa điểm</span>
                <div className="flex items-center gap-1.5">
                  <Button type="button" variant="outline" size="sm" disabled>
                    Trước
                  </Button>
                  <Button type="button" variant="outline" size="sm" disabled>
                    Sau
                  </Button>
                </div>
              </div>
            </div>
          ) : places.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Chưa có địa điểm nào"
                description="Kho dữ liệu địa điểm hiện đang trống. Bạn có thể thêm địa điểm mới hoặc nhập dữ liệu từ tệp."
                icon={<MapPin size={22} />}
                actionLabel="Thêm địa điểm"
                onAction={canWrite ? () => setAddOpen(true) : undefined}
                secondaryActionLabel="Nhập dữ liệu"
                onSecondaryAction={canWrite ? () => setImportOpen(true) : undefined}
              />
            </div>
          ) : filteredPlaces.length === 0 ? (
            <div>
              <div className="p-6">
                <EmptyState
                  title="Không tìm thấy địa điểm phù hợp"
                  description="Thử bỏ bớt bộ lọc hoặc đổi từ khóa tìm kiếm."
                  actionLabel="Xóa tất cả bộ lọc"
                  onAction={handleClearFilters}
                />
              </div>
              <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm text-muted-foreground sm:px-5">
                <span className="tabular-nums">0 kết quả</span>
              </div>
            </div>
          ) : (
            <>
              <Table className="min-w-[1050px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Tên</TableHead>
                    <TableHead>Vị trí</TableHead>
                    <TableHead>Loại</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead>Kiểm tra gần nhất</TableHead>
                    <TableHead className="w-14 text-right">
                      <span className="sr-only">Thao tác</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedPlaces.map((place) => {
                    const checkInfo = getPlaceCheckInfo(place.lastCheckedAt);
                    const transitions = PLACE_STATUS_TRANSITIONS[place.status];

                    return (
                      <TableRow key={place.id}>
                        <TableCell>
                          <div className="flex min-w-[200px] items-center gap-3">
                            <PlaceThumbnail src={place.imageUrl} alt={place.name} />
                            <button
                              type="button"
                              onClick={(e) => openPlaceDrawer(place.id, e.currentTarget)}
                              title={place.name}
                              className="cursor-pointer truncate text-left font-medium text-foreground transition-colors hover:text-primary hover:underline"
                            >
                              {place.name}
                            </button>
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {place.location}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {place.category}
                        </TableCell>
                        <TableCell>
                          <PlaceStatusBadge status={place.status} />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-2 whitespace-nowrap tabular-nums">
                            <span
                              className={
                                checkInfo.isUnchecked
                                  ? "text-muted-foreground"
                                  : "text-foreground"
                              }
                            >
                              {checkInfo.formattedDate}
                            </span>
                            {checkInfo.isOverdue90 && checkInfo.daysSince !== null ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    type="button"
                                    className="inline-flex cursor-help items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-warning hover:bg-[var(--color-warning-soft)]"
                                    aria-label={`Quá ${checkInfo.daysSince} ngày chưa kiểm tra`}
                                  >
                                    <span>Quá {checkInfo.daysSince} ngày</span>
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  Đã vượt mốc 90 ngày kể từ lần kiểm tra gần nhất (mốc 30/11/2026).
                                </TooltipContent>
                              </Tooltip>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9"
                                disabled={updatingId === place.id}
                                aria-label={`Thao tác cho ${place.name}`}
                              >
                                <DotsThree size={20} weight="bold" aria-hidden="true" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuLabel>Thao tác</DropdownMenuLabel>
                              <DropdownMenuItem onSelect={() => openPlaceDrawer(place.id)}>
                                <Eye size={15} aria-hidden="true" />
                                <span>Xem chi tiết</span>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuLabel>Chuyển trạng thái</DropdownMenuLabel>
                              {transitions.map((t) => (
                                <DropdownMenuItem
                                  key={t.next}
                                  disabled={!canWrite}
                                  onSelect={() => handleStatusTransition(place.id, t.next)}
                                >
                                  <span>{t.label}</span>
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {/* Pagination Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3.5 text-sm text-muted-foreground sm:px-5">
                <p className="tabular-nums">
                  Hiển thị {startIndex}–{endIndex} trên {formatNumber(filteredPlaces.length)}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs">Số dòng/trang</span>
                    <Select value={String(pageSize)} onValueChange={handlePageSizeChange}>
                      <SelectTrigger className="h-9 w-18 text-xs" aria-label="Số dòng mỗi trang">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5</SelectItem>
                        <SelectItem value="8">8</SelectItem>
                        <SelectItem value="12">12</SelectItem>
                        <SelectItem value="20">20</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <nav aria-label="Phân trang địa điểm" className="flex max-w-full flex-wrap items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-9 w-9"
                      disabled={safePage <= 1}
                      aria-label="Trang trước"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    >
                      <CaretLeft size={15} aria-hidden="true" />
                    </Button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <Button
                        key={pageNum}
                        type="button"
                        variant={pageNum === safePage ? "default" : "outline"}
                        size="icon"
                        className="h-9 w-9 tabular-nums"
                        aria-current={pageNum === safePage ? "page" : undefined}
                        aria-label={`Trang ${pageNum}`}
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    ))}

                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-9 w-9"
                      disabled={safePage >= totalPages}
                      aria-label="Trang sau"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    >
                      <CaretRight size={15} aria-hidden="true" />
                    </Button>
                  </nav>
                </div>
              </div>
            </>
          )}
        </Card>

      {/* Detail Drawer & Modals */}
      <PlaceDetailDrawer
        key={selectedPlace?.id ?? "none"}
        canEdit={canWrite}
        place={selectedPlace}
        onClose={closePlaceDrawer}
        onUpdateDetails={handleUpdateDetails}
        onChangeStatus={handleStatusTransition}
        onMarkChecked={handleMarkChecked}
        updatingId={updatingId}
      />

      <AddPlaceDialog
        open={addOpen && canWrite}
        onOpenChange={setAddOpen}
        onCreate={handleCreatePlace}
      />

      <ImportPlacesDialog
        open={importOpen && canWrite}
        onOpenChange={setImportOpen}
        existingPlaces={places}
        onImportConfirm={handleBatchImport}
        onViewImportedBatch={handleViewImportedBatch}
      />
    </div>
  );
}
