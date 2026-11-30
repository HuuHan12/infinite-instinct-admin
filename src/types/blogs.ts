export type BlogStatus = "pending" | "published" | "hidden";

export type BlogTimeRange = "all" | "24h" | "7d" | "30d";

export interface BlogHistoryEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  reason?: string;
  internalNote?: string;
  statusAfter: BlogStatus;
}

export interface BlogPostItem {
  id: string;
  title: string;
  authorUsername: string;
  authorInitials: string;
  topic: string;
  tags: string[];
  coverImageUrl?: string;
  coverCaption?: string;
  /** Plain-text content separated by blank lines; never rendered as raw HTML. */
  content: string;
  status: BlogStatus;
  submittedAtIso: string;
  submittedDisplayLabel: string;
  submittedFullLabel: string;
  publishedAtLabel?: string;
  reviewerName?: string;
  hideReason?: string;
  internalNote: string;
  history: BlogHistoryEntry[];
}

export type BlogsScenario = "normal" | "empty" | "error";
