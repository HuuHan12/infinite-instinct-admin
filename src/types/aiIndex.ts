export type SearchScope = "all" | "places" | "hotels";
export type SearchMethod = "fulltext" | "vector" | "hybrid";
export type SearchTopK = 5 | 10;

export type IndexChangeType = "Thêm mới" | "Chỉnh sửa" | "Ngừng hiển thị";

export type ReindexMode = "pending" | "full";

export type ReindexJobStatus =
  | "idle"
  | "running"
  | "succeeded"
  | "failed"
  | "cancelled";

export type ReindexStageId =
  | "reading"
  | "embedding"
  | "writing"
  | "verifying";

export type ReindexStageStatus =
  | "pending"
  | "running"
  | "succeeded"
  | "failed"
  | "cancelled";

export interface ReindexStageState {
  id: ReindexStageId;
  label: string;
  status: ReindexStageStatus;
  error?: string;
}

export interface PendingIndexChange {
  id: string;
  entityType: "Địa điểm" | "Khách sạn";
  entityName: string;
  changeType: IndexChangeType;
  /** Mô tả ngắn chi tiết thay đổi nếu có, ví dụ "Sửa giờ mở cửa" */
  changeSummary?: string;
  changedAt: string;
}

export interface IndexStatusSnapshot {
  pgvectorStatusLabel: string;
  indexedPlacesCount: number;
  indexedHotelsCount: number;
  pendingChanges: PendingIndexChange[];
  lastUpdatedLabel: string;
  indexVersion: number;
}

export interface ReindexJobState {
  jobId: string;
  mode: ReindexMode;
  status: ReindexJobStatus;
  snapshotChangeIds: string[];
  snapshotCount: number;
  targetTotalCount: number;
  processedCount: number;
  progressPercent: number;
  etaSeconds: number | null;
  actorName: string;
  stages: ReindexStageState[];
  failedStage?: ReindexStageId;
  startedAt: string;
  finishedAt?: string;
  error?: string;
}

export interface SearchResultItem {
  id: string;
  rank: number;
  name: string;
  entityType: "Địa điểm" | "Khách sạn";
  category: string;
  location: string;
  score: number;
  linkedPlaceId?: string;
  description: string;
}

export interface MethodSearchResult {
  method: SearchMethod;
  latencyMs: number;
  items: SearchResultItem[];
  error?: string;
}

export interface SearchPlaygroundResponse {
  query: string;
  scope: SearchScope;
  topK: SearchTopK;
  columns: Record<SearchMethod, MethodSearchResult>;
}
