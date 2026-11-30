import { usePageWriteAccess } from "@/hooks/usePageWriteAccess";
import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowsClockwise, CircleNotch, MagnifyingGlass } from "@phosphor-icons/react";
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
import { Input } from "@/component/ui/input";
import { Label } from "@/component/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/component/ui/select";
import { Skeleton } from "@/component/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/component/ui/tabs";
import { PendingChangesDrawer } from "@/routes/ai/index/components/PendingChangesDrawer";
import { ReindexModal } from "@/routes/ai/index/components/ReindexModal";
import { ReindexProgressPanel } from "@/routes/ai/index/components/ReindexProgressPanel";
import { SearchMethodColumn } from "@/routes/ai/index/components/SearchMethodColumn";
import { PlaceDetailDrawer } from "@/routes/places/components/PlaceDetailDrawer";
import { aiIndexService } from "@/services/aiIndexService";
import { placesService } from "@/services/placesService";
import type {
  IndexStatusSnapshot,
  ReindexJobState,
  ReindexMode,
  SearchMethod,
  SearchPlaygroundResponse,
  SearchResultItem,
  SearchScope,
  SearchTopK,
} from "@/types/aiIndex";
import type { PlaceItem, PlaceStatus, UpdatePlaceDetailsInput } from "@/types/places";
import { formatNumber } from "@/utils/format";

const DEFAULT_QUERY = "quán cà phê yên tĩnh view hồ ở Đà Lạt";

const SCOPE_LABELS: Record<SearchScope, string> = {
  all: "Tất cả",
  places: "Địa điểm",
  hotels: "Khách sạn",
};

export default function AIIndexPage() {
  const canWrite = usePageWriteAccess("/admin/ai/index");
  const [searchParams] = useSearchParams();
  const fromEval = searchParams.get("from") === "eval";
  const initialQuery = fromEval ? searchParams.get("query") ?? "" : DEFAULT_QUERY;
  const initialScope: SearchScope = fromEval && searchParams.get("scope") === "hotels" ? "hotels" : "places";
  const [statusLoading, setStatusLoading] = React.useState(true);
  const [indexStatus, setIndexStatus] = React.useState<IndexStatusSnapshot | null>(null);
  const [pendingDrawerOpen, setPendingDrawerOpen] = React.useState(false);

  // Reindex modal, floating progress panel & job state
  const [reindexModalOpen, setReindexModalOpen] = React.useState(false);
  const [activeReindexJob, setActiveReindexJob] = React.useState<ReindexJobState | null>(
    () => aiIndexService.getActiveReindexJob()
  );
  const [progressPanelVisible, setProgressPanelVisible] = React.useState<boolean>(() =>
    Boolean(aiIndexService.getActiveReindexJob())
  );
  const [progressPanelMinimized, setProgressPanelMinimized] = React.useState(false);
  const indexVersionRef = React.useRef(
    aiIndexService.getIndexStatusSync().indexVersion
  );
  const prevJobStatusRef = React.useRef<ReindexJobState["status"] | null>(
    aiIndexService.getActiveReindexJob()?.status ?? null
  );

  // Search form state
  const [queryInput, setQueryInput] = React.useState(initialQuery);
  const [scopeInput, setScopeInput] = React.useState<SearchScope>(initialScope);
  const [topKInput, setTopKInput] = React.useState<SearchTopK>(5);
  const [errorMethodSim, setErrorMethodSim] = React.useState<SearchMethod | "none">("none");
  const [queryError, setQueryError] = React.useState<string | null>(null);

  // Search results state
  const [searching, setSearching] = React.useState(!fromEval);
  const [inFlightKey, setInFlightKey] = React.useState<string>(
    `${DEFAULT_QUERY}|places|5`
  );
  const [searchResponse, setSearchResponse] =
    React.useState<SearchPlaygroundResponse | null>(null);
  const [executedIndexVersion, setExecutedIndexVersion] = React.useState<number>(1);
  const [mobileMethodTab, setMobileMethodTab] = React.useState<SearchMethod>("hybrid");
  const searchSeqRef = React.useRef(0);

  // Item preview / linked PlaceDetailDrawer state
  const [linkedPlace, setLinkedPlace] = React.useState<PlaceItem | null>(null);
  const [previewItem, setPreviewItem] = React.useState<SearchResultItem | null>(null);
  const [updatingPlaceId, setUpdatingPlaceId] = React.useState<string | null>(null);

  const runSearch = React.useCallback(
    async (
      query: string,
      scope: SearchScope,
      topK: SearchTopK,
      errorMethod: SearchMethod | "none"
    ) => {
      const seq = ++searchSeqRef.current;
      setInFlightKey(`${query}|${scope}|${topK}`);
      setSearching(true);

      try {
        const res = await aiIndexService.searchPlayground({
          query,
          scope,
          topK,
          errorMethod,
        });
        // Discard stale responses if a newer search was triggered
        if (seq !== searchSeqRef.current) return;
        setSearchResponse(res);
        setExecutedIndexVersion(indexVersionRef.current);
      } finally {
        if (seq === searchSeqRef.current) {
          setSearching(false);
        }
      }
    },
    []
  );

  React.useEffect(() => {
    let active = true;
    const initSeq = ++searchSeqRef.current;

    aiIndexService
      .getIndexStatus()
      .then((snap) => {
        if (active) {
          indexVersionRef.current = snap.indexVersion;
          setIndexStatus(snap);
        }
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });

    if (!fromEval) aiIndexService
      .searchPlayground({
        query: DEFAULT_QUERY,
        scope: "places",
        topK: 5,
        errorMethod: "none",
      })
      .then((res) => {
        if (active && initSeq === searchSeqRef.current) {
          setSearchResponse(res);
        }
      })
      .finally(() => {
        if (active && initSeq === searchSeqRef.current) {
          setSearching(false);
        }
      });

    return () => {
      active = false;
    };
  }, [fromEval]);

  // Subscribe to singleton reindex job updates (StrictMode & route-change safe)
  React.useEffect(() => {
    const syncFromService = () => {
      const nextJob = aiIndexService.getActiveReindexJob();
      const nextStatus = aiIndexService.getIndexStatusSync();
      indexVersionRef.current = nextStatus.indexVersion;
      setActiveReindexJob(nextJob);
      setIndexStatus(nextStatus);

      const prevStatus = prevJobStatusRef.current;
      const currStatus = nextJob?.status ?? null;
      if (prevStatus !== currStatus && currStatus) {
        if (currStatus === "succeeded") {
          toast.success(
            "Đã cập nhật chỉ mục mô phỏng thành công (không tự chạy lại tìm thử)."
          );
        } else if (currStatus === "failed") {
          toast.error(nextJob?.error ?? "Cập nhật chỉ mục mô phỏng thất bại.");
        } else if (currStatus === "cancelled") {
          toast.info("Đã hủy cập nhật chỉ mục mô phỏng.");
        }
      }
      prevJobStatusRef.current = currStatus;
    };

    const unsubscribe = aiIndexService.subscribe(syncFromService);
    return unsubscribe;
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = queryInput.trim();
    if (!trimmed) {
      setQueryError("Vui lòng nhập truy vấn trước khi tìm thử.");
      return;
    }
    const currentKey = `${trimmed}|${scopeInput}|${topKInput}`;
    if (searching && currentKey === inFlightKey) {
      return;
    }
    setQueryError(null);
    setQueryInput(trimmed);
    void runSearch(trimmed, scopeInput, topKInput, errorMethodSim);
  };

  const handleRetryMethod = (method: SearchMethod) => {
    if (!searchResponse) return;
    setErrorMethodSim("none");
    void runSearch(
      searchResponse.query,
      searchResponse.scope,
      searchResponse.topK,
      errorMethodSim === method ? "none" : errorMethodSim
    );
  };

  const isReindexRunning = activeReindexJob?.status === "running";

  const handleOpenReindexModal = () => {
    if (!canWrite) return;
    const existingJob = aiIndexService.getActiveReindexJob();
    if (existingJob?.status === "running") {
      setActiveReindexJob(existingJob);
      setProgressPanelVisible(true);
      setProgressPanelMinimized(false);
      return;
    }
    if (existingJob) {
      if (!canWrite) return;
    aiIndexService.clearFinishedReindexJob();
      setActiveReindexJob(null);
      prevJobStatusRef.current = null;
    }
    setReindexModalOpen(true);
  };

  const handleStartReindex = (mode: ReindexMode) => {
    if (!canWrite) return;
    try {
      const { job } = aiIndexService.startReindexJob({ mode });
      prevJobStatusRef.current = job.status;
      setActiveReindexJob(job);
      setReindexModalOpen(false);
      setProgressPanelVisible(true);
      setProgressPanelMinimized(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Không thể bắt đầu cập nhật chỉ mục."
      );
    }
  };

  const handleCancelReindex = () => {
    if (!canWrite) return;
    aiIndexService.cancelActiveReindexJob();
  };

  const handleDismissFinishedJob = () => {
    if (!canWrite) return;
    aiIndexService.clearFinishedReindexJob();
    setActiveReindexJob(null);
    setProgressPanelVisible(false);
    prevJobStatusRef.current = null;
  };

  // ID-only intersection across all 3 non-error columns
  const intersectionIds = React.useMemo(() => {
    const result = new Set<string>();
    if (!searchResponse) return result;
    const { fulltext, vector, hybrid } = searchResponse.columns;
    if (fulltext.error || vector.error || hybrid.error) return result;

    const vectorIds = new Set(vector.items.map((i) => i.id));
    const hybridIds = new Set(hybrid.items.map((i) => i.id));
    for (const item of fulltext.items) {
      if (vectorIds.has(item.id) && hybridIds.has(item.id)) {
        result.add(item.id);
      }
    }
    return result;
  }, [searchResponse]);

  const currentFormKey = `${queryInput.trim()}|${scopeInput}|${topKInput}`;
  const isSameSearchInFlight = searching && currentFormKey === inFlightKey;

  const isFormDirtyVsExecuted = Boolean(
    searchResponse &&
      (queryInput.trim() !== searchResponse.query ||
        scopeInput !== searchResponse.scope ||
        topKInput !== searchResponse.topK)
  );

  const handleSelectResultItem = async (item: SearchResultItem) => {
    if (item.linkedPlaceId) {
      try {
        const place = await placesService.getPlaceById(item.linkedPlaceId);
        setLinkedPlace(place);
        return;
      } catch {
        // Fallback to quick preview if not found in mock store
      }
    }
    setPreviewItem(item);
  };

  const handleUpdatePlaceDetails = async (
    placeId: string,
    input: UpdatePlaceDetailsInput
  ) => {
    if (!canWrite) return;
    setUpdatingPlaceId(placeId);
    try {
      const updated = await placesService.updatePlaceDetails(placeId, input);
      setLinkedPlace(updated);
      toast.success(`Đã cập nhật "${updated.name}" trong phiên.`);
    } finally {
      setUpdatingPlaceId(null);
    }
  };

  const handleChangePlaceStatus = async (
    placeId: string,
    nextStatus: PlaceStatus,
    reason?: string
  ) => {
    if (!canWrite) return;
    setUpdatingPlaceId(placeId);
    try {
      const updated = await placesService.updatePlaceStatus(placeId, nextStatus, reason);
      setLinkedPlace(updated);
      toast.success(`Đã cập nhật trạng thái "${updated.name}".`);
    } finally {
      setUpdatingPlaceId(null);
    }
  };

  const handleMarkPlaceChecked = async (placeId: string) => {
    if (!canWrite) return;
    setUpdatingPlaceId(placeId);
    try {
      const updated = await placesService.markPlaceChecked(placeId);
      setLinkedPlace(updated);
      toast.success(`Đã đánh dấu đã kiểm tra "${updated.name}".`);
    } finally {
      setUpdatingPlaceId(null);
    }
  };

  return (
    <div className="space-y-5">
      {!canWrite && <p role="status" className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">Chế độ chỉ xem: anh có thể tra cứu và lọc dữ liệu; thao tác cập nhật không khả dụng với vai trò này.</p>}
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[28px] font-semibold leading-[1.3] text-foreground">
            Chỉ mục &amp; Tìm thử
          </h1>
          <Badge variant="warning" className="rounded-md font-medium">
            • Dữ liệu mẫu
          </Badge>
        </div>

        <Button
          type="button"
          disabled={!canWrite || statusLoading || !indexStatus}
          onClick={handleOpenReindexModal}
          aria-busy={isReindexRunning}
          variant={isReindexRunning ? "secondary" : "default"}
          className="min-h-10 self-start sm:self-auto"
        >
          <ArrowsClockwise
            size={16}
            className={isReindexRunning ? "animate-spin" : undefined}
            aria-hidden="true"
          />
          <span>{isReindexRunning ? "Đang cập nhật..." : "Cập nhật lại chỉ mục"}</span>
        </Button>
      </div>

      {/* 4-Card Status Bar */}
      {statusLoading || !indexStatus ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card>
            <CardContent className="p-4 sm:p-5">
              <p className="text-xs font-medium text-muted-foreground">pgvector</p>
              <p className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-success">
                <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
                <span>{indexStatus.pgvectorStatusLabel}</span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 sm:p-5">
              <p className="text-xs font-medium text-muted-foreground">Đã lập chỉ mục</p>
              <p className="mt-1.5 text-sm font-semibold text-foreground tabular-nums">
                {formatNumber(indexStatus.indexedPlacesCount)} địa điểm ·{" "}
                {formatNumber(indexStatus.indexedHotelsCount)} khách sạn
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 sm:p-5">
              <p className="text-xs font-medium text-muted-foreground">
                Thay đổi chờ cập nhật
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                {isReindexRunning ? (
                  <button
                    type="button"
                    onClick={() => {
                      setProgressPanelVisible(true);
                      setProgressPanelMinimized(false);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-primary hover:underline tabular-nums"
                  >
                    <CircleNotch size={14} className="animate-spin" aria-hidden="true" />
                    <span>
                      {formatNumber(
                        activeReindexJob?.snapshotCount ?? indexStatus.pendingChanges.length
                      )}{" "}
                      · đang xử lý
                    </span>
                  </button>
                ) : (
                  <span className="text-base font-semibold text-warning tabular-nums">
                    {formatNumber(indexStatus.pendingChanges.length)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setPendingDrawerOpen(true)}
                  className="cursor-pointer text-sm font-medium text-primary hover:underline"
                >
                  Xem
                </button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 sm:p-5">
              <p className="text-xs font-medium text-muted-foreground">Cập nhật gần nhất</p>
              <p className="mt-1.5 text-sm font-semibold text-foreground tabular-nums">
                {indexStatus.lastUpdatedLabel}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Search Playground Form */}
      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[17px] font-semibold text-foreground">Tìm thử</h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Mô phỏng lỗi:</span>
              <Select
                value={errorMethodSim}
                onValueChange={(v) => setErrorMethodSim(v as SearchMethod | "none")}
              >
                <SelectTrigger className="h-8 w-36 text-xs" aria-label="Mô phỏng lỗi cột tìm thử">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Không lỗi</SelectItem>
                  <SelectItem value="fulltext">Lỗi Fulltext</SelectItem>
                  <SelectItem value="vector">Lỗi Vector</SelectItem>
                  <SelectItem value="hybrid">Lỗi Hybrid</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <form onSubmit={handleSearchSubmit} noValidate className="space-y-2.5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
              <div className="min-w-0 flex-1 space-y-1.5">
                <Label htmlFor="ai-search-query">Truy vấn</Label>
                <div className="relative">
                  <MagnifyingGlass
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="ai-search-query"
                    type="search"
                    value={queryInput}
                    onChange={(e) => {
                      setQueryInput(e.target.value);
                      if (queryError) setQueryError(null);
                    }}
                    placeholder="Ví dụ: quán cà phê yên tĩnh view hồ ở Đà Lạt"
                    aria-invalid={Boolean(queryError)}
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-end">
                <div className="space-y-1.5 sm:w-36">
                  <Label htmlFor="ai-search-scope">Phạm vi</Label>
                  <Select
                    value={scopeInput}
                    onValueChange={(v) => setScopeInput(v as SearchScope)}
                  >
                    <SelectTrigger id="ai-search-scope">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả</SelectItem>
                      <SelectItem value="places">Địa điểm</SelectItem>
                      <SelectItem value="hotels">Khách sạn</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 sm:w-28">
                  <Label htmlFor="ai-search-topk">Số kết quả</Label>
                  <Select
                    value={String(topKInput)}
                    onValueChange={(v) => setTopKInput(Number(v) as SearchTopK)}
                  >
                    <SelectTrigger id="ai-search-topk">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">Top 5</SelectItem>
                      <SelectItem value="10">Top 10</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  type="submit"
                  disabled={isSameSearchInFlight}
                  className="col-span-2 min-h-10 sm:col-span-1 sm:px-5"
                >
                  {isSameSearchInFlight ? "Đang tìm..." : "Tìm thử"}
                </Button>
              </div>
            </div>

            {queryError ? (
              <p role="alert" className="text-xs text-destructive">
                {queryError}
              </p>
            ) : null}
          </form>

          {searchResponse ? (
            <div className="mt-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>
                  Kết quả đang hiển thị cho:{" "}
                  <strong className="text-foreground">«{searchResponse.query}»</strong> · Phạm vi:{" "}
                  <strong className="text-foreground">
                    {SCOPE_LABELS[searchResponse.scope]}
                  </strong>{" "}
                  · Top {searchResponse.topK}
                </span>
                {isFormDirtyVsExecuted ? (
                  <Badge variant="warning" className="text-[11px]">
                    Đã sửa bộ lọc — bấm Tìm thử để cập nhật kết quả
                  </Badge>
                ) : null}
              </div>

              {isReindexRunning ? (
                <div
                  role="status"
                  className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-primary"
                >
                  Đang cập nhật chỉ mục ở nền — Tìm thử vẫn sử dụng phiên bản chỉ mục hiện tại (v
                  {executedIndexVersion}) cho đến khi toàn bộ tác vụ hoàn tất.
                </div>
              ) : null}

              {indexStatus && indexStatus.indexVersion > executedIndexVersion ? (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-xs text-foreground"
                >
                  <span>
                    Chỉ mục vừa được cập nhật (phiên bản v{indexStatus.indexVersion}). Kết quả bên dưới vẫn giữ từ lần tìm trước (v{executedIndexVersion}).
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-xs"
                    disabled={searching}
                    onClick={() => {
                      void runSearch(
                        searchResponse.query,
                        searchResponse.scope,
                        searchResponse.topK,
                        errorMethodSim
                      );
                    }}
                  >
                    Chạy lại truy vấn
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* 3 Result Columns: Desktop 3-col Grid / Mobile & Tablet Tabs */}
      <div className="hidden lg:grid lg:grid-cols-3 lg:gap-4">
        <SearchMethodColumn
          method="fulltext"
          result={searchResponse?.columns.fulltext}
          loading={searching}
          intersectionIds={intersectionIds}
          onSelectItem={handleSelectResultItem}
          onRetryMethod={handleRetryMethod}
        />
        <SearchMethodColumn
          method="vector"
          result={searchResponse?.columns.vector}
          loading={searching}
          intersectionIds={intersectionIds}
          onSelectItem={handleSelectResultItem}
          onRetryMethod={handleRetryMethod}
        />
        <SearchMethodColumn
          method="hybrid"
          result={searchResponse?.columns.hybrid}
          loading={searching}
          intersectionIds={intersectionIds}
          onSelectItem={handleSelectResultItem}
          onRetryMethod={handleRetryMethod}
        />
      </div>

      <div className="lg:hidden">
        <Tabs
          value={mobileMethodTab}
          onValueChange={(v) => setMobileMethodTab(v as SearchMethod)}
        >
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="fulltext">FULLTEXT</TabsTrigger>
            <TabsTrigger value="vector">VECTOR</TabsTrigger>
            <TabsTrigger value="hybrid">HYBRID</TabsTrigger>
          </TabsList>
          <TabsContent value="fulltext">
            <SearchMethodColumn
              method="fulltext"
              result={searchResponse?.columns.fulltext}
              loading={searching}
              intersectionIds={intersectionIds}
              onSelectItem={handleSelectResultItem}
              onRetryMethod={handleRetryMethod}
            />
          </TabsContent>
          <TabsContent value="vector">
            <SearchMethodColumn
              method="vector"
              result={searchResponse?.columns.vector}
              loading={searching}
              intersectionIds={intersectionIds}
              onSelectItem={handleSelectResultItem}
              onRetryMethod={handleRetryMethod}
            />
          </TabsContent>
          <TabsContent value="hybrid">
            <SearchMethodColumn
              method="hybrid"
              result={searchResponse?.columns.hybrid}
              loading={searching}
              intersectionIds={intersectionIds}
              onSelectItem={handleSelectResultItem}
              onRetryMethod={handleRetryMethod}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Drawers & Modals */}
      <PendingChangesDrawer
        open={pendingDrawerOpen}
        onClose={() => setPendingDrawerOpen(false)}
        changes={indexStatus?.pendingChanges ?? []}
      />

      {indexStatus ? (
        <ReindexModal
          open={reindexModalOpen && canWrite}
          onOpenChange={setReindexModalOpen}
          indexStatus={indexStatus}
          activeJob={activeReindexJob}
          onStartReindex={handleStartReindex}
          onDismissFinishedJob={handleDismissFinishedJob}
        />
      ) : null}

      {activeReindexJob && canWrite ? (
        <ReindexProgressPanel
          job={activeReindexJob}
          visible={progressPanelVisible}
          minimized={progressPanelMinimized}
          onMinimizeChange={setProgressPanelMinimized}
          onHide={() => setProgressPanelVisible(false)}
          onCancelJob={handleCancelReindex}
          onRetryJob={handleStartReindex}
          onRerunSearch={() => {
            if (searchResponse) {
              void runSearch(
                searchResponse.query,
                searchResponse.scope,
                searchResponse.topK,
                errorMethodSim
              );
            }
          }}
        />
      ) : null}

      {/* Linked PlaceDetailDrawer (reused from /admin/places) */}
      <PlaceDetailDrawer
        key={linkedPlace?.id ?? "none"}
        canEdit={canWrite}
        place={linkedPlace}
        onClose={() => setLinkedPlace(null)}
        onUpdateDetails={handleUpdatePlaceDetails}
        onChangeStatus={handleChangePlaceStatus}
        onMarkChecked={handleMarkPlaceChecked}
        updatingId={updatingPlaceId}
      />

      {/* Fallback Preview Dialog for Hotels or unlinked mock documents */}
      <Dialog
        open={Boolean(previewItem)}
        onOpenChange={(open) => !open && setPreviewItem(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{previewItem?.name}</DialogTitle>
            <DialogDescription>
              {previewItem?.entityType} · {previewItem?.category} · {previewItem?.location}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <p className="text-foreground">{previewItem?.description}</p>
            <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              {previewItem?.entityType === "Khách sạn"
                ? "Trang chi tiết Khách sạn (/admin/hotels) chưa triển khai — đang hiển thị xem nhanh dữ liệu mẫu."
                : "Bản ghi tìm thử mẫu độc lập — chưa liên kết hồ sơ chi tiết trong danh sách địa điểm."}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPreviewItem(null)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
