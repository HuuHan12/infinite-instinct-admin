import { INITIAL_INDEX_STATUS, MOCK_INDEX_CORPUS } from "@/mocks/aiIndex";
import type {
  IndexStatusSnapshot,
  MethodSearchResult,
  PendingIndexChange,
  ReindexJobState,
  ReindexMode,
  ReindexStageId,
  ReindexStageState,
  SearchMethod,
  SearchPlaygroundResponse,
  SearchResultItem,
  SearchScope,
  SearchTopK,
} from "@/types/aiIndex";

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

let indexStatusStore: IndexStatusSnapshot = {
  ...INITIAL_INDEX_STATUS,
  pendingChanges: INITIAL_INDEX_STATUS.pendingChanges.map((item) => ({ ...item })),
};

let activeReindexJob: ReindexJobState | null = null;
let activeJobPromise: Promise<{ job: ReindexJobState; status: IndexStatusSnapshot }> | null = null;
let activeJobTimer: ReturnType<typeof setTimeout> | null = null;
let activeJobResolve:
  | ((value: { job: ReindexJobState; status: IndexStatusSnapshot }) => void)
  | null = null;
let jobSeq = 0;
const excludedEntityNames = new Set<string>();
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function clearActiveTimer() {
  if (activeJobTimer !== null) {
    clearTimeout(activeJobTimer);
    activeJobTimer = null;
  }
}

function cloneStatus(): IndexStatusSnapshot {
  return {
    ...indexStatusStore,
    pendingChanges: indexStatusStore.pendingChanges.map((item) => ({ ...item })),
  };
}

function cloneJob(job: ReindexJobState): ReindexJobState {
  return {
    ...job,
    snapshotChangeIds: [...job.snapshotChangeIds],
    stages: job.stages.map((s) => ({ ...s })),
  };
}

function buildInitialStages(): ReindexStageState[] {
  return [
    { id: "reading", label: "Đọc thay đổi", status: "running" },
    { id: "embedding", label: "Tạo embeddings", status: "pending" },
    { id: "writing", label: "Ghi chỉ mục", status: "pending" },
    { id: "verifying", label: "Kiểm tra mẫu", status: "pending" },
  ];
}

const STAGE_ERROR_MESSAGES: Record<ReindexStageId, string> = {
  reading: "Không thể đọc hàng đợi thay đổi mô phỏng.",
  embedding: "Lỗi tạo vector embeddings mô phỏng.",
  writing: "Không thể ghi vector vào pgvector mô phỏng.",
  verifying: "Kiểm tra tìm thử mẫu sau cập nhật không đạt.",
};

function formatCurrentTimeLabel(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return `30/11/2026 ${hh}:${min}`;
}

function normalizeQuery(q: string): string {
  return q.normalize("NFC").trim().toLowerCase();
}

export const aiIndexService = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  async getIndexStatus(): Promise<IndexStatusSnapshot> {
    await delay(140);
    return cloneStatus();
  },

  getIndexStatusSync(): IndexStatusSnapshot {
    return cloneStatus();
  },

  getActiveReindexJob(): ReindexJobState | null {
    return activeReindexJob ? cloneJob(activeReindexJob) : null;
  },

  clearFinishedReindexJob(): void {
    if (activeReindexJob && activeReindexJob.status !== "running") {
      activeReindexJob = null;
      notifyListeners();
    }
  },

  pushSimulatedPendingChange(change: PendingIndexChange): IndexStatusSnapshot {
    indexStatusStore = {
      ...indexStatusStore,
      pendingChanges: [change, ...indexStatusStore.pendingChanges],
    };
    notifyListeners();
    return cloneStatus();
  },

  cancelActiveReindexJob(): ReindexJobState | null {
    if (!activeReindexJob || activeReindexJob.status !== "running") {
      return activeReindexJob ? cloneJob(activeReindexJob) : null;
    }

    clearActiveTimer();
    const cancelledJob: ReindexJobState = {
      ...cloneJob(activeReindexJob),
      status: "cancelled",
      etaSeconds: null,
      finishedAt: formatCurrentTimeLabel(),
      error: "Tác vụ đã bị hủy bởi quản trị viên. Toàn bộ thay đổi chưa áp dụng vẫn được giữ nguyên.",
      stages: activeReindexJob.stages.map((stage) =>
        stage.status === "running" ? { ...stage, status: "cancelled" } : { ...stage }
      ),
    };
    activeReindexJob = cancelledJob;
    activeJobPromise = null;

    const resolveFn = activeJobResolve;
    activeJobResolve = null;
    notifyListeners();
    resolveFn?.({ job: cloneJob(cancelledJob), status: cloneStatus() });

    return cloneJob(cancelledJob);
  },

  startReindexJob(params: {
    mode: ReindexMode;
    simulateError?: boolean;
    failAtStage?: ReindexStageId;
    durationMs?: number;
  }): {
    job: ReindexJobState;
    promise: Promise<{ job: ReindexJobState; status: IndexStatusSnapshot }>;
  } {
    if (activeReindexJob?.status === "running" && activeJobPromise) {
      return {
        job: cloneJob(activeReindexJob),
        promise: activeJobPromise,
      };
    }

    const snapshotChanges = indexStatusStore.pendingChanges.map((item) => ({ ...item }));
    const snapshotIds = snapshotChanges.map((c) => c.id);
    const totalEligible =
      indexStatusStore.indexedPlacesCount + indexStatusStore.indexedHotelsCount;

    if (params.mode === "pending" && snapshotIds.length === 0) {
      throw new Error("Không có thay đổi chờ nào để cập nhật.");
    }

    const targetTotalCount =
      params.mode === "pending" ? snapshotIds.length : totalEligible;

    jobSeq += 1;
    const initialJob: ReindexJobState = {
      jobId: `reindex-job-${jobSeq}`,
      mode: params.mode,
      status: "running",
      snapshotChangeIds: snapshotIds,
      snapshotCount: snapshotIds.length,
      targetTotalCount,
      processedCount: 0,
      progressPercent: 0,
      etaSeconds: null,
      actorName: "Minh Anh (mô phỏng)",
      stages: buildInitialStages(),
      startedAt: formatCurrentTimeLabel(),
    };
    activeReindexJob = initialJob;
    notifyListeners();

    const stepMs = Math.max(20, Math.round((params.durationMs ?? 1400) / 4));
    const failStage: ReindexStageId | null =
      params.failAtStage ?? (params.simulateError ? "writing" : null);

    const stageTargets: Array<{
      stageIndex: number;
      stageId: ReindexStageId;
      ratio: number;
      eta: number;
    }> = [
      { stageIndex: 0, stageId: "reading", ratio: 0.25, eta: 35 },
      { stageIndex: 1, stageId: "embedding", ratio: 0.58, eta: 22 },
      { stageIndex: 2, stageId: "writing", ratio: 0.9, eta: 8 },
      { stageIndex: 3, stageId: "verifying", ratio: 1, eta: 0 },
    ];

    const promise = new Promise<{ job: ReindexJobState; status: IndexStatusSnapshot }>(
      (resolve) => {
        activeJobResolve = resolve;

        const runStageStep = (stepIdx: number) => {
          if (!activeReindexJob || activeReindexJob.status !== "running") return;

          const currentStageInfo = stageTargets[stepIdx];
          if (!currentStageInfo) return;

          // Check simulated failure at the currently running stage
          if (failStage === currentStageInfo.stageId) {
            const errMsg = STAGE_ERROR_MESSAGES[currentStageInfo.stageId];
            const failedJob: ReindexJobState = {
              ...cloneJob(activeReindexJob),
              status: "failed",
              failedStage: currentStageInfo.stageId,
              etaSeconds: null,
              finishedAt: formatCurrentTimeLabel(),
              error: `${errMsg} Các thay đổi chưa áp dụng vẫn được giữ nguyên.`,
              stages: activeReindexJob.stages.map((st, idx) =>
                idx === currentStageInfo.stageIndex
                  ? { ...st, status: "failed", error: errMsg }
                  : { ...st }
              ),
            };
            activeReindexJob = failedJob;
            activeJobPromise = null;
            activeJobResolve = null;
            clearActiveTimer();
            notifyListeners();
            resolve({ job: cloneJob(failedJob), status: cloneStatus() });
            return;
          }

          const isLastStep = stepIdx === stageTargets.length - 1;
          if (!isLastStep) {
            const rawProcessed = Math.round(targetTotalCount * currentStageInfo.ratio);
            const nextProcessed = Math.min(
              Math.max(activeReindexJob.processedCount, Math.max(1, rawProcessed)),
              Math.max(1, targetTotalCount - 1)
            );
            const nextPercent = Math.min(
              95,
              Math.max(
                activeReindexJob.progressPercent,
                Math.round((nextProcessed / Math.max(1, targetTotalCount)) * 100)
              )
            );

            const updatedStages = activeReindexJob.stages.map((st, idx) => {
              if (idx <= currentStageInfo.stageIndex) {
                return { ...st, status: "succeeded" as const };
              }
              if (idx === currentStageInfo.stageIndex + 1) {
                return { ...st, status: "running" as const };
              }
              return { ...st };
            });

            activeReindexJob = {
              ...cloneJob(activeReindexJob),
              processedCount: nextProcessed,
              progressPercent: nextPercent,
              etaSeconds: currentStageInfo.eta,
              stages: updatedStages,
            };
            notifyListeners();

            activeJobTimer = setTimeout(() => runStageStep(stepIdx + 1), stepMs);
            return;
          }

          // Final step ("verifying") succeeded -> atomically commit mock store
          const snapshotIdSet = new Set(snapshotIds);
          const processedChanges = indexStatusStore.pendingChanges.filter((chg) =>
            snapshotIdSet.has(chg.id)
          );
          const remainingChanges = indexStatusStore.pendingChanges.filter(
            (chg) => !snapshotIdSet.has(chg.id)
          );

          let addedPlaces = 0;
          let addedHotels = 0;
          for (const chg of processedChanges) {
            if (chg.changeType === "Thêm mới") {
              if (chg.entityType === "Địa điểm") addedPlaces += 1;
              else addedHotels += 1;
            } else if (chg.changeType === "Ngừng hiển thị") {
              if (chg.entityType === "Địa điểm") addedPlaces -= 1;
              else addedHotels -= 1;
              excludedEntityNames.add(chg.entityName.trim().toLowerCase());
            }
          }

          indexStatusStore = {
            ...indexStatusStore,
            indexedPlacesCount: Math.max(0, indexStatusStore.indexedPlacesCount + addedPlaces),
            indexedHotelsCount: Math.max(0, indexStatusStore.indexedHotelsCount + addedHotels),
            pendingChanges: remainingChanges,
            lastUpdatedLabel: `${formatCurrentTimeLabel()} (thủ công)`,
            indexVersion: indexStatusStore.indexVersion + 1,
          };

          const succeededJob: ReindexJobState = {
            ...cloneJob(activeReindexJob),
            status: "succeeded",
            processedCount: targetTotalCount,
            progressPercent: 100,
            etaSeconds: 0,
            finishedAt: formatCurrentTimeLabel(),
            stages: activeReindexJob.stages.map((st) => ({
              ...st,
              status: "succeeded" as const,
            })),
          };
          activeReindexJob = succeededJob;
          activeJobPromise = null;
          activeJobResolve = null;
          clearActiveTimer();
          notifyListeners();
          resolve({ job: cloneJob(succeededJob), status: cloneStatus() });
        };

        activeJobTimer = setTimeout(() => runStageStep(0), stepMs);
      }
    );

    activeJobPromise = promise;
    return {
      job: cloneJob(initialJob),
      promise,
    };
  },

  async reindexPendingChanges(simulateError = false): Promise<IndexStatusSnapshot> {
    const { promise } = this.startReindexJob({ mode: "pending", simulateError });
    const result = await promise;
    if (result.job.status === "failed") {
      throw new Error(result.job.error ?? "Cập nhật chỉ mục mô phỏng thất bại.");
    }
    return result.status;
  },

  async searchPlayground(params: {
    query: string;
    scope: SearchScope;
    topK: SearchTopK;
    errorMethod?: SearchMethod | "none";
  }): Promise<SearchPlaygroundResponse> {
    await delay(210);

    const trimmedQuery = params.query.trim();
    const normQuery = normalizeQuery(trimmedQuery);

    const scopedDocs = MOCK_INDEX_CORPUS.filter((doc) => {
      if (excludedEntityNames.has(doc.name.trim().toLowerCase())) {
        return false;
      }
      if (params.scope === "places") return doc.entityType === "Địa điểm";
      if (params.scope === "hotels") return doc.entityType === "Khách sạn";
      return true;
    });

    // Match docs whose name, location, category, or keywords overlap the query terms
    const queryTerms = normQuery.split(/\s+/).filter((t) => t.length >= 2);
    const matchedDocs = scopedDocs.filter((doc) => {
      const hay = `${doc.name} ${doc.category} ${doc.location} ${doc.keywords.join(" ")}`.toLowerCase();
      return queryTerms.some((term) => hay.includes(term));
    });

    const buildMethodResult = (
      method: SearchMethod,
      scoreKey: "baseFulltext" | "baseVector" | "baseHybrid",
      latencyMs: number
    ): MethodSearchResult => {
      if (params.errorMethod === method) {
        return {
          method,
          latencyMs,
          items: [],
          error: `Không thể truy vấn ${method.toUpperCase()} (lỗi mô phỏng).`,
        };
      }

      const sorted: SearchResultItem[] = [...matchedDocs]
        .sort((a, b) => b[scoreKey] - a[scoreKey])
        .slice(0, params.topK)
        .map((doc, idx) => ({
          id: doc.id,
          rank: idx + 1,
          name: doc.name,
          entityType: doc.entityType,
          category: doc.category,
          location: doc.location,
          score: doc[scoreKey],
          linkedPlaceId: doc.linkedPlaceId,
          description: doc.description,
        }));

      return {
        method,
        latencyMs,
        items: sorted,
      };
    };

    return {
      query: trimmedQuery,
      scope: params.scope,
      topK: params.topK,
      columns: {
        fulltext: buildMethodResult("fulltext", "baseFulltext", 38),
        vector: buildMethodResult("vector", "baseVector", 112),
        hybrid: buildMethodResult("hybrid", "baseHybrid", 146),
      },
    };
  },

  resetMockStore() {
    clearActiveTimer();
    activeJobResolve = null;
    indexStatusStore = {
      ...INITIAL_INDEX_STATUS,
      pendingChanges: INITIAL_INDEX_STATUS.pendingChanges.map((item) => ({ ...item })),
    };
    activeReindexJob = null;
    activeJobPromise = null;
    jobSeq = 0;
    excludedEntityNames.clear();
    listeners.clear();
  },
};
