import type { ImageCredit } from "@/types/media";
export type PlaceStatus = "draft" | "review" | "published" | "hidden";

export type PlaceCategory =
  | "Chợ & mua sắm"
  | "Danh lam"
  | "Di sản"
  | "Khu vui chơi"
  | "Ẩm thực"
  | "Bãi biển";

export interface PlaceRevisionChange {
  field: string;
  before: string;
  after: string;
}

export interface PlaceRevision {
  id: string;
  actor: string;
  action: string;
  at: string; // dd/MM/yyyy HH:mm
  changes?: PlaceRevisionChange[];
  reportRef?: {
    code: string;
    summary: string;
  };
}

export interface PlaceImageItem {
  id: string;
  url: string;
  caption?: string;
  credit?: ImageCredit;
}

export interface PlaceCoordinates {
  lat: number;
  lng: number;
}

export interface PlaceItem {
  id: string;
  name: string;
  location: string;
  province: string;
  address: string;
  category: PlaceCategory;
  status: PlaceStatus;
  description: string;
  imageUrl?: string;
  imageCredit?: ImageCredit;
  images: PlaceImageItem[];
  coordinates: PlaceCoordinates | null;
  openingHours: string | null;
  ticketPriceVND: number | null; // 0 = Miễn phí, null = Chưa có dữ liệu
  dataSource: string;
  importBatchId?: string;
  lastCheckedAt: string | null; // YYYY-MM-DD or null if never checked
  revisions: PlaceRevision[];
}

export interface CreatePlaceInput {
  name: string;
  category: PlaceCategory;
  province: string;
  location: string;
  address: string;
  description: string;
  imageUrl?: string;
}

export interface UpdatePlaceDetailsInput {
  name: string;
  category: PlaceCategory;
  province: string;
  location: string;
  address: string;
  description: string;
  coordinates: PlaceCoordinates | null;
  openingHours: string | null;
  ticketPriceVND: number | null;
  dataSource: string;
}

export interface PlaceCheckInfo {
  isUnchecked: boolean;
  formattedDate: string;
  daysSince: number | null;
  isOverdue90: boolean;
}

export type PlacesScenario = "normal" | "empty" | "error";
