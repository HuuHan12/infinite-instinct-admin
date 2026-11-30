import * as React from "react";
import { toast } from "sonner";
import {
  ArrowsClockwise,
  Buildings,
  DotsThree,
  MagnifyingGlass,
  Star,
  WarningCircle,
} from "@phosphor-icons/react";
import { EmptyState } from "@/component/shared/EmptyState";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { Card, CardContent } from "@/component/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import { cn } from "@/lib/utils";
import {
  HOTEL_SOURCE_LABELS,
  HOTEL_SYNC_LABELS,
  HOTEL_VISIBILITY_LABELS,
} from "@/mocks/hotels";
import { HotelDetailDrawer } from "@/routes/hotels/components/HotelDetailDrawer";
import { SyncCacheModal } from "@/routes/hotels/components/SyncCacheModal";
import { hotelsService } from "@/services/hotelsService";
import type {
  CacheSyncOutcome,
  CacheSyncScope,
  HotelItem,
  HotelQuotaSnapshot,
  HotelSource,
  HotelStatusFilter,
  HotelVisibilityStatus,
} from "@/types/hotels";
import { formatNumber } from "@/utils/format";

const PAGE_SIZE = 6;

export default function HotelsPage() {
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [hotels, setHotels] = React.useState<HotelItem[]>([]);
  const [quota, setQuota] = React.useState<HotelQuotaSnapshot>(() =>
    hotelsService.getQuotaSnapshot()
  );

  // Filters
  const [searchInput, setSearchInput] = React.useState("");
  const [provinceFilter, setProvinceFilter] = React.useState("all");
  const [sourceFilter, setSourceFilter] = React.useState<"all" | HotelSource>(
    "all"
  );
  const [statusFilter, setStatusFilter] =
    React.useState<HotelStatusFilter>("all");
  const [page, setPage] = React.useState(1);

  // Modals / Drawers / Sync state
  const [selectedHotel, setSelectedHotel] = React.useState<HotelItem | null>(
    null
  );
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const [syncModalOpen, setSyncModalOpen] = React.useState(false);
  const [syncing, setSyncing] = React.useState(false);
  const [brokenImages, setBrokenImages] = React.useState<Record<string, boolean>>(
    {}
  );

  const loadHotels = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await hotelsService.getHotels("normal");
      setHotels(list);
      // Read quota snapshot without resetting usedRequests
      setQuota(hotelsService.getQuotaSnapshot());
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Không thể tải danh sách khách sạn."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    hotelsService
      .getHotels("normal")
      .then((list) => {
        if (!active) return;
        setHotels(list);
        setQuota(hotelsService.getQuotaSnapshot());
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách khách sạn."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const provinces = React.useMemo(() => {
    const set = new Set<string>();
    for (const h of hotels) set.add(h.province);
    return Array.from(set).sort((a, b) => a.localeCompare(b, "vi"));
  }, [hotels]);

  const filteredHotels = React.useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    return hotels.filter((h) => {
      if (q && !h.name.toLowerCase().includes(q)) return false;
      if (provinceFilter !== "all" && h.province !== provinceFilter) {
        return false;
      }
      if (sourceFilter !== "all" && h.source !== sourceFilter) return false;
      if (statusFilter === "active" && h.visibilityStatus !== "active") {
        return false;
      }
      if (statusFilter === "hidden" && h.visibilityStatus !== "hidden") {
        return false;
      }
      if (statusFilter === "sync_failed" && h.syncStatus !== "failed") {
        return false;
      }
      if (statusFilter === "sync_never" && h.syncStatus !== "never") {
        return false;
      }
      return true;
    });
  }, [hotels, searchInput, provinceFilter, sourceFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredHotels.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedHotels = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredHotels.slice(start, start + PAGE_SIZE);
  }, [filteredHotels, safePage]);

  const hasActiveFilter =
    searchInput.trim() !== "" ||
    provinceFilter !== "all" ||
    sourceFilter !== "all" ||
    statusFilter !== "all";

  const handleClearFilters = () => {
    setSearchInput("");
    setProvinceFilter("all");
    setSourceFilter("all");
    setStatusFilter("all");
    setPage(1);
  };

  const remainingQuota = Math.max(0, quota.totalRequests - quota.usedRequests);
  const quotaPercent = Math.min(
    100,
    Math.round((quota.usedRequests / Math.max(1, quota.totalRequests)) * 100)
  );

  const handleToggleVisibility = async (
    hotelId: string,
    nextStatus: HotelVisibilityStatus,
    reason: string
  ) => {
    setUpdatingId(hotelId);
    try {
      const updated = await hotelsService.toggleHotelVisibility(
        hotelId,
        nextStatus,
        reason
      );
      setHotels((prev) => prev.map((h) => (h.id === hotelId ? updated : h)));
      if (selectedHotel?.id === hotelId) {
        setSelectedHotel(updated);
      }
      toast.success(
        `Đã chuyển "${updated.name}" sang ${HOTEL_VISIBILITY_LABELS[nextStatus]}.`
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmSync = async (
    scope: CacheSyncScope,
    simulateOutcome?: CacheSyncOutcome
  ) => {
    if (syncing) return;
    setSyncing(true);
    try {
      const result = await hotelsService.syncBookingCache({
        scope,
        simulateOutcome,
      });
      const updatedHotels = await hotelsService.getHotels("normal");
      setHotels(updatedHotels);
      setQuota(result.quota);
      if (selectedHotel) {
        const refreshed = updatedHotels.find((h) => h.id === selectedHotel.id);
        if (refreshed) setSelectedHotel(refreshed);
      }
      setSyncModalOpen(false);
      if (result.outcome === "succeeded") {
        toast.success(result.message);
      } else if (result.outcome === "partial") {
        toast.warning(result.message);
      } else {
        toast.error(result.message);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Đồng bộ cache mô phỏng thất bại."
      );
    } finally {
      setSyncing(false);
    }
  };

  const startIdx =
    filteredHotels.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(safePage * PAGE_SIZE, filteredHotels.length);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-[28px] font-semibold leading-[1.3] text-foreground">
            Khách sạn
          </h1>
          <p className="text-sm text-muted-foreground tabular-nums">
            <span>{formatNumber(hotels.length)} khách sạn</span>
            <span className="mx-1.5">·</span>
            <span className="font-medium text-primary">Dữ liệu mẫu</span>
          </p>
        </div>

        <Button
          type="button"
          disabled={loading || syncing || remainingQuota <= 0}
          onClick={() => setSyncModalOpen(true)}
          className="min-h-10 self-start sm:self-auto"
        >
          <ArrowsClockwise
            size={16}
            className={syncing ? "animate-spin" : undefined}
            aria-hidden="true"
          />
          <span>
            {syncing
              ? "Đang đồng bộ..."
              : remainingQuota <= 0
              ? "Hết hạn mức đồng bộ"
              : "Đồng bộ cache"}
          </span>
        </Button>
      </div>

      {/* Monthly Quota Bar */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-foreground">
              Hạn mức Booking/RapidAPI {quota.monthLabel} (mô phỏng)
            </span>
            <span className="text-sm font-semibold text-primary tabular-nums">
              {quota.usedRequests}/{quota.totalRequests} request
            </span>
            <div
              role="progressbar"
              aria-label="Hạn mức đồng bộ Booking/RapidAPI"
              aria-valuemin={0}
              aria-valuemax={quota.totalRequests}
              aria-valuenow={quota.usedRequests}
              className="h-2 w-28 overflow-hidden rounded-full bg-muted"
            >
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  remainingQuota <= 0 ? "bg-destructive" : "bg-primary"
                )}
                style={{ width: `${quotaPercent}%` }}
              />
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              Còn {remainingQuota} request · làm mới {quota.resetDateLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="tabular-nums">
              Đồng bộ gần nhất{" "}
              <strong className="font-semibold text-foreground">
                {quota.lastBatchSyncAt}
              </strong>
            </span>
            <Badge
              variant={
                quota.lastBatchOutcome === "succeeded"
                  ? "success"
                  : quota.lastBatchOutcome === "partial"
                  ? "warning"
                  : "destructive"
              }
            >
              •{" "}
              {quota.lastBatchOutcome === "succeeded"
                ? "Thành công"
                : quota.lastBatchOutcome === "partial"
                ? "Một phần"
                : "Thất bại"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center">
        <div className="relative flex-1 lg:max-w-xs">
          <MagnifyingGlass
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Tìm tên khách sạn"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm tên khách sạn..."
            className="pl-9"
          />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:items-center">
          <Select
            value={provinceFilter}
            onValueChange={(v) => {
              setProvinceFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Lọc vị trí" className="w-full lg:w-[170px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Vị trí: Tất cả</SelectItem>
              {provinces.map((prov) => (
                <SelectItem key={prov} value={prov}>
                  {prov}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={sourceFilter}
            onValueChange={(v) => {
              setSourceFilter(v as "all" | HotelSource);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Lọc nguồn" className="w-full lg:w-[190px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Nguồn: Tất cả</SelectItem>
              <SelectItem value="booking_rapidapi">Booking/RapidAPI</SelectItem>
              <SelectItem value="manual">Nhập thủ công</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v as HotelStatusFilter);
              setPage(1);
            }}
          >
            <SelectTrigger
              aria-label="Lọc trạng thái"
              className="w-full lg:w-[195px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Trạng thái: Tất cả</SelectItem>
              <SelectItem value="active">Hiển thị: Hoạt động</SelectItem>
              <SelectItem value="hidden">Hiển thị: Tạm ẩn</SelectItem>
              <SelectItem value="sync_failed">Đồng bộ: Thất bại</SelectItem>
              <SelectItem value="sync_never">Đồng bộ: Chưa đồng bộ</SelectItem>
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

      {/* Main Content */}
      {loading ? (
        <Card>
          <CardContent className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-lg" />
            ))}
          </CardContent>
        </Card>
      ) : loadError ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title="Không thể tải danh sách khách sạn"
              description={loadError}
              icon={<WarningCircle size={24} className="text-destructive" />}
              actionLabel="Thử lại"
              onAction={() => void loadHotels()}
            />
          </CardContent>
        </Card>
      ) : hotels.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title="Chưa có khách sạn nào"
              description="Danh sách khách sạn mẫu hiện đang trống."
              icon={<Buildings size={24} />}
            />
          </CardContent>
        </Card>
      ) : filteredHotels.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title="Không tìm thấy khách sạn phù hợp"
              description="Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc vị trí/nguồn/trạng thái."
              icon={<MagnifyingGlass size={22} />}
              actionLabel="Xóa lọc"
              onAction={handleClearFilters}
            />
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Khách sạn</TableHead>
                  <TableHead>Vị trí</TableHead>
                  <TableHead>Nguồn</TableHead>
                  <TableHead className="text-right">Giá tham khảo/đêm</TableHead>
                  <TableHead>Hiển thị</TableHead>
                  <TableHead>Đồng bộ</TableHead>
                  <TableHead>Đồng bộ gần nhất</TableHead>
                  <TableHead className="w-12 text-right">
                    <span className="sr-only">Thao tác</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedHotels.map((hotel) => {
                  const imgFailed = Boolean(brokenImages[hotel.id]);
                  return (
                    <TableRow key={hotel.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {hotel.imageUrl && !imgFailed ? (
                            <img
                              src={hotel.imageUrl}
                              alt=""
                              aria-hidden="true"
                              onError={() =>
                                setBrokenImages((prev) => ({
                                  ...prev,
                                  [hotel.id]: true,
                                }))
                              }
                              className="h-10 w-10 shrink-0 rounded-lg border border-border object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
                              <Buildings size={18} aria-hidden="true" />
                            </div>
                          )}

                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setSelectedHotel(hotel)}
                              className="cursor-pointer truncate text-left text-sm font-semibold text-foreground hover:text-primary hover:underline"
                            >
                              {hotel.name}
                            </button>
                            <div
                              className="mt-0.5 flex items-center gap-0.5 text-warning"
                              aria-label={`${hotel.stars} sao`}
                            >
                              {Array.from({ length: hotel.stars }).map((_, i) => (
                                <Star
                                  key={i}
                                  size={12}
                                  weight="fill"
                                  aria-hidden="true"
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="whitespace-nowrap text-sm text-foreground">
                        {hotel.location}
                      </TableCell>

                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {HOTEL_SOURCE_LABELS[hotel.source]}
                      </TableCell>

                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {hotel.referencePriceVND !== null ? (
                          <div>
                            <span className="text-sm font-semibold text-foreground">
                              {formatNumber(hotel.referencePriceVND)} đ
                            </span>
                            {hotel.priceUpdatedAt ? (
                              <span className="block text-[11px] text-muted-foreground">
                                {hotel.priceUpdatedAt}
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-muted-foreground">
                            Chưa có dữ liệu
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="whitespace-nowrap">
                        <Badge
                          variant={
                            hotel.visibilityStatus === "active"
                              ? "success"
                              : "secondary"
                          }
                        >
                          • {HOTEL_VISIBILITY_LABELS[hotel.visibilityStatus]}
                        </Badge>
                      </TableCell>

                      <TableCell className="whitespace-nowrap">
                        <Badge
                          variant={
                            hotel.syncStatus === "failed"
                              ? "destructive"
                              : hotel.syncStatus === "succeeded"
                              ? "outline"
                              : "warning"
                          }
                        >
                          {HOTEL_SYNC_LABELS[hotel.syncStatus]}
                        </Badge>
                      </TableCell>

                      <TableCell
                        className={cn(
                          "whitespace-nowrap text-sm tabular-nums",
                          hotel.syncStatus === "failed"
                            ? "font-medium text-destructive"
                            : "text-muted-foreground"
                        )}
                      >
                        {hotel.lastSyncedAt ?? "Chưa đồng bộ"}
                      </TableCell>

                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              aria-label={`Thao tác cho ${hotel.name}`}
                            >
                              <DotsThree size={18} weight="bold" aria-hidden="true" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onSelect={() => setSelectedHotel(hotel)}
                            >
                              Xem chi tiết
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <span className="tabular-nums">
              Hiển thị {startIdx}–{endIdx} trên {filteredHotels.length}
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
        </Card>
      )}

      {/* Detail Drawer */}
      <HotelDetailDrawer
        key={selectedHotel?.id ?? "none"}
        hotel={selectedHotel}
        onClose={() => setSelectedHotel(null)}
        onToggleVisibility={handleToggleVisibility}
        updatingId={updatingId}
      />

      {/* Sync Cache Modal */}
      <SyncCacheModal
        open={syncModalOpen}
        onOpenChange={setSyncModalOpen}
        quota={quota}
        isSyncing={syncing}
        onConfirmSync={handleConfirmSync}
      />
    </div>
  );
}
