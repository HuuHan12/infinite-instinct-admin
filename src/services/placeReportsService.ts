import {
  INITIAL_PLACE_REPORTS,
  isReportOverdue48h,
  MOCK_REPORTS_REFERENCE_NOW_ISO,
} from "@/mocks/placeReports";
import type {
  DismissReasonCategory,
  MockReporterNotification,
  PlaceReportCounts,
  PlaceReportItem,
  PlaceReportsScenario,
} from "@/types/placeReports";

const DISMISS_CATEGORY_LABELS: Record<DismissReasonCategory, string> = {
  accurate_current: "Thông tin hiện tại đã đúng",
  duplicate: "Trùng báo cáo khác",
  insufficient_evidence: "Không đủ bằng chứng",
  other: "Khác",
};

const delay = (ms = 160) => new Promise((resolve) => setTimeout(resolve, ms));

let reportsStore: PlaceReportItem[] = INITIAL_PLACE_REPORTS.map((r) => ({
  ...r,
  evidenceImages: r.evidenceImages.map((img) => ({ ...img })),
  suggested: r.suggested ? { ...r.suggested } : undefined,
  history: r.history.map((h) => ({ ...h })),
}));

let notificationsStore: MockReporterNotification[] = [];

const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function cloneReport(r: PlaceReportItem): PlaceReportItem {
  return {
    ...r,
    evidenceImages: r.evidenceImages.map((img) => ({ ...img })),
    suggested: r.suggested
      ? {
          ...r.suggested,
          coordinates: r.suggested.coordinates
            ? { ...r.suggested.coordinates }
            : undefined,
        }
      : undefined,
    history: r.history.map((h) => ({ ...h })),
  };
}

function formatCurrentMockTimestamp(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return `30/11/2026 ${hh}:${min}`;
}

export const placeReportsService = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  getReportCounts(): PlaceReportCounts {
    let pending = 0;
    let inProgress = 0;
    let overdue48h = 0;
    let resolved = 0;
    let dismissed = 0;

    for (const r of reportsStore) {
      if (r.status === "pending") pending += 1;
      else if (r.status === "in_progress") inProgress += 1;
      else if (r.status === "resolved") resolved += 1;
      else if (r.status === "dismissed") dismissed += 1;

      if (isReportOverdue48h(r, MOCK_REPORTS_REFERENCE_NOW_ISO)) {
        overdue48h += 1;
      }
    }

    return {
      pending,
      inProgress,
      open: pending + inProgress,
      overdue48h,
      resolved,
      dismissed,
      total: reportsStore.length,
    };
  },

  async getReports(
    scenario: PlaceReportsScenario = "normal"
  ): Promise<PlaceReportItem[]> {
    await delay(160);

    if (scenario === "error") {
      throw new Error(
        "Không thể tải danh sách báo cáo thông tin sai (lỗi mô phỏng). Vui lòng thử lại."
      );
    }

    if (scenario === "empty") {
      return [];
    }

    return reportsStore.map(cloneReport);
  },

  async startProcessing(reportId: string): Promise<PlaceReportItem> {
    await delay(140);
    const existing = reportsStore.find((r) => r.id === reportId);
    if (!existing) {
      throw new Error("Không tìm thấy báo cáo cần tiếp nhận.");
    }
    if (existing.status !== "pending") {
      return cloneReport(existing);
    }

    const updated: PlaceReportItem = {
      ...cloneReport(existing),
      status: "in_progress",
      history: [
        {
          id: `hist-${Date.now()}`,
          at: formatCurrentMockTimestamp(),
          actor: "Minh Anh",
          action: "Tiếp nhận xử lý báo cáo",
          statusAfter: "in_progress",
        },
        ...existing.history,
      ],
    };

    reportsStore = reportsStore.map((r) => (r.id === reportId ? updated : r));
    notifyListeners();
    return cloneReport(updated);
  },

  async saveInternalNote(reportId: string, note: string): Promise<PlaceReportItem> {
    await delay(120);
    const existing = reportsStore.find((r) => r.id === reportId);
    if (!existing) {
      throw new Error("Không tìm thấy báo cáo.");
    }
    const updated: PlaceReportItem = {
      ...cloneReport(existing),
      internalNote: note,
    };
    reportsStore = reportsStore.map((r) => (r.id === reportId ? updated : r));
    notifyListeners();
    return cloneReport(updated);
  },

  async recordPlaceEdit(
    reportId: string,
    summaryNote?: string
  ): Promise<PlaceReportItem> {
    await delay(100);
    const existing = reportsStore.find((r) => r.id === reportId);
    if (!existing) {
      throw new Error("Không tìm thấy báo cáo.");
    }
    const updated: PlaceReportItem = {
      ...cloneReport(existing),
      editedFromReport: true,
      history: [
        {
          id: `hist-${Date.now()}`,
          at: formatCurrentMockTimestamp(),
          actor: "Minh Anh",
          action: "Cập nhật thông tin địa điểm liên quan",
          note: summaryNote,
          statusAfter: existing.status,
        },
        ...existing.history,
      ],
    };

    reportsStore = reportsStore.map((r) => (r.id === reportId ? updated : r));
    notifyListeners();
    return cloneReport(updated);
  },

  async resolveReport(
    reportId: string,
    params: { note?: string; reason?: string; simulateError?: boolean }
  ): Promise<PlaceReportItem> {
    await delay(180);

    if (params.simulateError) {
      throw new Error("Không thể lưu trạng thái đã xử lý (lỗi mô phỏng).");
    }

    const existing = reportsStore.find((r) => r.id === reportId);
    if (!existing) {
      throw new Error("Không tìm thấy báo cáo.");
    }
    if (existing.status === "resolved" || existing.status === "dismissed") {
      throw new Error("Báo cáo này đã kết thúc xử lý.");
    }

    const trimmedReason = params.reason?.trim() ?? "";
    if (!existing.editedFromReport && !trimmedReason) {
      throw new Error(
        "Vui lòng nhập lý do khi đánh dấu đã xử lý mà chưa chỉnh sửa địa điểm."
      );
    }

    const finalNote = params.note !== undefined ? params.note : existing.internalNote;
    const updated: PlaceReportItem = {
      ...cloneReport(existing),
      status: "resolved",
      internalNote: finalNote,
      resolutionReason:
        trimmedReason || "Đã đối chiếu và cập nhật thông tin địa điểm.",
      history: [
        {
          id: `hist-${Date.now()}`,
          at: formatCurrentMockTimestamp(),
          actor: "Minh Anh",
          action: "Đánh dấu đã xử lý",
          note: trimmedReason || finalNote.trim() || undefined,
          statusAfter: "resolved",
        },
        ...existing.history,
      ],
    };

    reportsStore = reportsStore.map((r) => (r.id === reportId ? updated : r));
    notifyListeners();
    return cloneReport(updated);
  },

  getReporterNotifications(): MockReporterNotification[] {
    return notificationsStore.map((n) => ({ ...n }));
  },

  async dismissReport(
    reportId: string,
    params: {
      category?: DismissReasonCategory;
      reason?: string;
      duplicateOfCode?: string;
      note: string;
      notifyReporter?: boolean;
      simulateError?: boolean;
    }
  ): Promise<PlaceReportItem> {
    await delay(180);

    if (params.simulateError) {
      throw new Error("Không thể bỏ qua báo cáo (lỗi mô phỏng). Vui lòng thử lại.");
    }

    const existing = reportsStore.find((r) => r.id === reportId);
    if (!existing) {
      throw new Error("Không tìm thấy báo cáo.");
    }
    if (existing.status === "resolved" || existing.status === "dismissed") {
      throw new Error(
        `Báo cáo ${existing.code} đã được xử lý trước đó. Vui lòng tải lại danh sách thay vì ghi đè.`
      );
    }

    const trimmedNote = params.note.trim();
    if (!trimmedNote) {
      throw new Error("Vui lòng nhập ghi chú xử lý.");
    }
    if (trimmedNote.length > 500) {
      throw new Error("Ghi chú xử lý không được vượt quá 500 ký tự.");
    }

    const category = params.category;
    if (category === "duplicate") {
      const dup = params.duplicateOfCode?.trim();
      if (!dup || dup === existing.code) {
        throw new Error("Vui lòng chọn mã báo cáo trùng hợp lệ (khác báo cáo hiện tại).");
      }
      const targetExists = reportsStore.some((r) => r.code === dup);
      if (!targetExists) {
        throw new Error("Mã báo cáo liên quan không tồn tại trong hệ thống.");
      }
    }

    const categoryLabel = category ? DISMISS_CATEGORY_LABELS[category] : "";
    const reasonText =
      params.reason?.trim() ||
      (category === "duplicate" && params.duplicateOfCode
        ? `${categoryLabel} (${params.duplicateOfCode})`
        : categoryLabel);

    if (!reasonText) {
      throw new Error("Vui lòng chọn lý do bỏ qua báo cáo.");
    }

    const nowLabel = formatCurrentMockTimestamp();
    const updated: PlaceReportItem = {
      ...cloneReport(existing),
      status: "dismissed",
      internalNote: trimmedNote,
      dismissCategory: category,
      dismissReason: reasonText,
      duplicateOfCode:
        category === "duplicate" ? params.duplicateOfCode?.trim() : undefined,
      notifiedReporter: Boolean(params.notifyReporter),
      history: [
        {
          id: `hist-${Date.now()}`,
          at: nowLabel,
          actor: "Minh Anh",
          action: "Bỏ qua báo cáo",
          note: `${reasonText} — ${trimmedNote}`,
          statusAfter: "dismissed",
        },
        ...existing.history,
      ],
    };

    reportsStore = reportsStore.map((r) => (r.id === reportId ? updated : r));

    if (params.notifyReporter) {
      const alreadyNotified = notificationsStore.some(
        (n) => n.reportId === existing.id
      );
      if (!alreadyNotified) {
        notificationsStore = [
          {
            id: `notif-rep-${Date.now()}`,
            reportId: existing.id,
            reportCode: existing.code,
            recipientUsername: existing.reporterUsername,
            // Polite generic message; never leaks internal admin note
            message: `Cảm ơn bạn đã gửi phản hồi về ${existing.placeName} (${existing.code}). Đội ngũ quản trị đã tiếp nhận và xem xét thông tin.`,
            createdAt: nowLabel,
          },
          ...notificationsStore,
        ];
      }
    }

    notifyListeners();
    return cloneReport(updated);
  },

  resetMockStore() {
    reportsStore = INITIAL_PLACE_REPORTS.map(cloneReport);
    notificationsStore = [];
    listeners.clear();
  },
};
