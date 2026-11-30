import { MOCK_PLACES, MOCK_PLACES_REFERENCE_DATE } from "@/mocks/places";
import type {
  CreatePlaceInput,
  PlaceCategory,
  PlaceCoordinates,
  PlaceItem,
  PlacesScenario,
  PlaceStatus,
  UpdatePlaceDetailsInput,
} from "@/types/places";

export interface BatchImportPlaceInput {
  name: string;
  category: PlaceCategory;
  province: string;
  location: string;
  address: string;
  coordinates: PlaceCoordinates | null;
  openingHours: string | null;
  ticketPriceVND: number | null;
  description: string;
}
import { formatNumber } from "@/utils/format";

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));

function formatCurrentMockTimestamp(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return `30/11/2026 ${hh}:${min}`;
}

function formatTicketForDiff(val: number | null): string {
  if (val === null) return "Chưa có dữ liệu";
  if (val === 0) return "Miễn phí (0 đ)";
  return `${formatNumber(val)} đ`;
}

export interface BatchImportResult {
  batchId: string;
  items: PlaceItem[];
}

let placesStore: PlaceItem[] = MOCK_PLACES.map((p) => ({
  ...p,
  images: [...p.images],
  revisions: [...p.revisions],
}));

const completedImportTokens = new Map<string, BatchImportResult>();

export const placesService = {
  async getPlaces(scenario: PlacesScenario = "normal"): Promise<PlaceItem[]> {
    await delay(180);

    if (scenario === "error") {
      throw new Error(
        "Không thể tải danh sách địa điểm (kịch bản lỗi mô phỏng). Vui lòng thử lại."
      );
    }

    if (scenario === "empty") {
      return [];
    }

    return placesStore.map((p) => ({
      ...p,
      images: [...p.images],
      revisions: [...p.revisions],
    }));
  },

  async getPlaceById(id: string): Promise<PlaceItem> {
    await delay(120);
    const found = placesStore.find((p) => p.id === id);
    if (!found) {
      throw new Error("Không tìm thấy thông tin địa điểm.");
    }
    return {
      ...found,
      images: [...found.images],
      revisions: [...found.revisions],
    };
  },

  async createPlace(input: CreatePlaceInput): Promise<PlaceItem> {
    await delay(200);
    const trimmedUrl = input.imageUrl?.trim() || undefined;

    const created: PlaceItem = {
      id: `plc-${Date.now()}`,
      name: input.name.trim(),
      location: input.location.trim(),
      province: input.province.trim(),
      address: input.address.trim(),
      category: input.category,
      status: "draft",
      description: input.description.trim(),
      imageUrl: trimmedUrl,
      images: trimmedUrl
        ? [{ id: `img-${Date.now()}`, url: trimmedUrl, caption: input.name.trim() }]
        : [],
      coordinates: null,
      openingHours: null,
      ticketPriceVND: null,
      dataSource: "Biên tập viên nội bộ (Demo)",
      lastCheckedAt: null,
      revisions: [
        {
          id: `rev-${Date.now()}`,
          actor: "Minh Anh",
          action: "Tạo mới địa điểm (Nháp — chỉ lưu trong phiên)",
          at: formatCurrentMockTimestamp(),
        },
      ],
    };

    placesStore = [created, ...placesStore];
    return { ...created, images: [...created.images], revisions: [...created.revisions] };
  },

  async updatePlaceDetails(
    id: string,
    input: UpdatePlaceDetailsInput,
    options?: { sourceReportCode?: string }
  ): Promise<PlaceItem> {
    await delay(220);
    const existing = placesStore.find((p) => p.id === id);
    if (!existing) {
      throw new Error("Không tìm thấy địa điểm cần cập nhật.");
    }

    const changes: Array<{ field: string; before: string; after: string }> = [];

    if (existing.name !== input.name.trim()) {
      changes.push({ field: "Tên địa điểm", before: existing.name, after: input.name.trim() });
    }
    if (existing.category !== input.category) {
      changes.push({ field: "Loại", before: existing.category, after: input.category });
    }
    if (existing.address !== input.address.trim()) {
      changes.push({ field: "Địa chỉ", before: existing.address, after: input.address.trim() });
    }
    if (existing.openingHours !== input.openingHours) {
      changes.push({
        field: "Giờ mở cửa",
        before: existing.openingHours ?? "Chưa có dữ liệu",
        after: input.openingHours ?? "Chưa có dữ liệu",
      });
    }
    if (existing.ticketPriceVND !== input.ticketPriceVND) {
      changes.push({
        field: "Giá vé",
        before: formatTicketForDiff(existing.ticketPriceVND),
        after: formatTicketForDiff(input.ticketPriceVND),
      });
    }
    const prevCoord = existing.coordinates
      ? `${existing.coordinates.lat}, ${existing.coordinates.lng}`
      : "Chưa có dữ liệu";
    const nextCoord = input.coordinates
      ? `${input.coordinates.lat}, ${input.coordinates.lng}`
      : "Chưa có dữ liệu";
    if (prevCoord !== nextCoord) {
      changes.push({ field: "Tọa độ", before: prevCoord, after: nextCoord });
    }

    const updated: PlaceItem = {
      ...existing,
      name: input.name.trim(),
      category: input.category,
      province: input.province.trim(),
      location: input.location.trim(),
      address: input.address.trim(),
      description: input.description.trim(),
      coordinates: input.coordinates,
      openingHours: input.openingHours,
      ticketPriceVND: input.ticketPriceVND,
      dataSource: input.dataSource.trim() || existing.dataSource,
      // Editing details intentionally does NOT overwrite lastCheckedAt
      revisions: [
        {
          id: `rev-${Date.now()}`,
          actor: "Minh Anh",
          action: options?.sourceReportCode
            ? `Cập nhật thông tin (từ báo cáo ${options.sourceReportCode})`
            : "Cập nhật thông tin chi tiết",
          at: formatCurrentMockTimestamp(),
          changes: changes.length > 0 ? changes : undefined,
        },
        ...existing.revisions,
      ],
    };

    placesStore = placesStore.map((p) => (p.id === id ? updated : p));
    return { ...updated, images: [...updated.images], revisions: [...updated.revisions] };
  },

  async updatePlaceStatus(
    id: string,
    nextStatus: PlaceStatus,
    reason?: string
  ): Promise<PlaceItem> {
    await delay(180);
    const statusLabelMap: Record<PlaceStatus, string> = {
      draft: "Nháp",
      review: "Chờ duyệt",
      published: "Đang hiển thị",
      hidden: "Ngừng hiển thị",
    };

    const existing = placesStore.find((p) => p.id === id);
    if (!existing) {
      throw new Error("Không tìm thấy địa điểm cần cập nhật.");
    }

    const trimmedReason = reason?.trim();
    const updated: PlaceItem = {
      ...existing,
      status: nextStatus,
      revisions: [
        {
          id: `rev-${Date.now()}`,
          actor: "Minh Anh",
          action: trimmedReason
            ? `Chuyển trạng thái sang ${statusLabelMap[nextStatus]} (Lý do: ${trimmedReason})`
            : `Chuyển trạng thái sang ${statusLabelMap[nextStatus]}`,
          at: formatCurrentMockTimestamp(),
          changes: [
            {
              field: "Trạng thái",
              before: statusLabelMap[existing.status],
              after: statusLabelMap[nextStatus],
            },
          ],
        },
        ...existing.revisions,
      ],
    };

    placesStore = placesStore.map((p) => (p.id === id ? updated : p));
    return { ...updated, images: [...updated.images], revisions: [...updated.revisions] };
  },

  async markPlaceChecked(id: string): Promise<PlaceItem> {
    await delay(180);
    const existing = placesStore.find((p) => p.id === id);
    if (!existing) {
      throw new Error("Không tìm thấy địa điểm.");
    }

    const updated: PlaceItem = {
      ...existing,
      lastCheckedAt: MOCK_PLACES_REFERENCE_DATE,
      revisions: [
        {
          id: `rev-${Date.now()}`,
          actor: "Minh Anh",
          action: "Đánh dấu đã kiểm tra định kỳ",
          at: formatCurrentMockTimestamp(),
          changes: [
            {
              field: "Ngày kiểm tra",
              before: existing.lastCheckedAt ?? "Chưa kiểm tra",
              after: "30/11/2026",
            },
          ],
        },
        ...existing.revisions,
      ],
    };

    placesStore = placesStore.map((p) => (p.id === id ? updated : p));
    return { ...updated, images: [...updated.images], revisions: [...updated.revisions] };
  },

  async importPlacesBatch(
    items: BatchImportPlaceInput[],
    sourceLabel: string,
    confirmationToken?: string
  ): Promise<BatchImportResult> {
    await delay(240);
    if (confirmationToken && completedImportTokens.has(confirmationToken)) {
      const cached = completedImportTokens.get(confirmationToken)!;
      return {
        batchId: cached.batchId,
        items: cached.items.map((p) => ({
          ...p,
          images: [...p.images],
          revisions: [...p.revisions],
        })),
      };
    }

    if (items.length === 0) {
      throw new Error("Không có địa điểm hợp lệ để nhập.");
    }

    const baseTime = Date.now();
    const batchId = `batch-${baseTime}`;
    const timestamp = formatCurrentMockTimestamp();

    const createdItems: PlaceItem[] = items.map((item, idx) => ({
      id: `plc-imp-${baseTime}-${idx}`,
      name: item.name.trim(),
      category: item.category,
      province: item.province.trim(),
      location: item.location.trim(),
      address: item.address.trim(),
      description: item.description.trim(),
      images: [],
      coordinates: item.coordinates,
      openingHours: item.openingHours,
      ticketPriceVND: item.ticketPriceVND,
      dataSource: sourceLabel,
      importBatchId: batchId,
      status: "draft",
      lastCheckedAt: null,
      revisions: [
        {
          id: `rev-imp-${baseTime}-${idx}`,
          actor: "Minh Anh",
          action: `Nhập hàng loạt từ ${sourceLabel} (Đợt ${batchId}, Nháp — chỉ lưu trong phiên)`,
          at: timestamp,
        },
      ],
    }));

    placesStore = [...createdItems, ...placesStore];
    const result: BatchImportResult = {
      batchId,
      items: createdItems.map((p) => ({
        ...p,
        images: [...p.images],
        revisions: [...p.revisions],
      })),
    };

    if (confirmationToken) {
      completedImportTokens.set(confirmationToken, result);
    }

    return result;
  },

  /** Reset in-memory session store (useful for automated tests). */
  resetMockStore() {
    placesStore = MOCK_PLACES.map((p) => ({
      ...p,
      images: [...p.images],
      revisions: [...p.revisions],
    }));
    completedImportTokens.clear();
  },
};
