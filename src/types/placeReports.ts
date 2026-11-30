export type PlaceReportErrorType =
  | "wrong_hours"
  | "wrong_location"
  | "wrong_price"
  | "closed"
  | "other";

export type PlaceReportStatus =
  | "pending"
  | "in_progress"
  | "resolved"
  | "dismissed";

export type PlaceReportStatusFilter = "all" | "open" | PlaceReportStatus;

export type PlaceReportTimeRange = "all" | "24h" | "7d" | "30d";

export type DismissReasonCategory =
  | "accurate_current"
  | "duplicate"
  | "insufficient_evidence"
  | "other";

export interface MockReporterNotification {
  id: string;
  reportId: string;
  reportCode: string;
  recipientUsername: string;
  message: string;
  createdAt: string;
}

export interface PlaceReportEvidenceImage {
  id: string;
  url: string;
  caption: string;
}

export interface PlaceReportSuggestedValue {
  openingHours?: string;
  ticketPriceVND?: number;
  coordinates?: { lat: number; lng: number };
  address?: string;
  closedNote?: string;
}

export interface PlaceReportHistoryEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  note?: string;
  statusAfter: PlaceReportStatus;
}

export interface PlaceReportItem {
  id: string;
  code: string;
  placeId: string;
  placeName: string;
  placeLocation: string;
  errorType: PlaceReportErrorType;
  status: PlaceReportStatus;
  reporterUsername: string;
  reporterInitials: string;
  reporterTotalReports: number;
  reporterAcceptedReports: number;
  description: string;
  evidenceImages: PlaceReportEvidenceImage[];
  suggested?: PlaceReportSuggestedValue;
  submittedAtIso: string;
  submittedDisplayLabel: string;
  submittedFullLabel: string;
  internalNote: string;
  resolutionReason?: string;
  dismissReason?: string;
  dismissCategory?: DismissReasonCategory;
  duplicateOfCode?: string;
  notifiedReporter?: boolean;
  editedFromReport?: boolean;
  history: PlaceReportHistoryEntry[];
}

export interface PlaceReportCounts {
  pending: number;
  inProgress: number;
  open: number;
  overdue48h: number;
  resolved: number;
  dismissed: number;
  total: number;
}

export type PlaceReportsScenario = "normal" | "empty" | "error";
