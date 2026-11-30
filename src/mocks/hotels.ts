import type {
  HotelItem,
  HotelQuotaSnapshot,
  HotelSource,
  HotelSyncStatus,
  HotelVisibilityStatus,
} from "@/types/hotels";

export const HOTEL_SOURCE_LABELS: Record<HotelSource, string> = {
  booking_rapidapi: "Booking/RapidAPI (mô phỏng)",
  manual: "Nhập thủ công",
};

export const HOTEL_VISIBILITY_LABELS: Record<HotelVisibilityStatus, string> = {
  active: "Hoạt động",
  hidden: "Tạm ẩn",
};

export const HOTEL_SYNC_LABELS: Record<HotelSyncStatus, string> = {
  never: "Chưa đồng bộ",
  running: "Đang chạy",
  succeeded: "Thành công",
  failed: "Thất bại",
};

const hotelSvgThumb = (bg: string, accent: string, label: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220"><rect width="320" height="220" fill="${bg}"/><rect x="36" y="46" width="110" height="144" rx="8" fill="${accent}" opacity="0.5"/><rect x="164" y="84" width="120" height="106" rx="8" fill="${accent}" opacity="0.3"/><text x="20" y="34" font-family="sans-serif" font-size="18" font-weight="600" fill="#ffffff">${label}</text></svg>`
  )}`;

export const INITIAL_HOTEL_QUOTA: HotelQuotaSnapshot = {
  monthLabel: "tháng 11",
  usedRequests: 12,
  totalRequests: 20,
  resetDateLabel: "01/12/2026",
  lastBatchSyncAt: "29/11/2026 22:00",
  lastBatchOutcome: "succeeded",
  lastBatchSummary: "Đồng bộ gần nhất thành công",
};

export const INITIAL_HOTELS: HotelItem[] = [
  {
    id: "htl-01",
    name: "Khách sạn Rex Sài Gòn",
    stars: 5,
    location: "Quận 1, TP. Hồ Chí Minh",
    province: "TP. Hồ Chí Minh",
    address: "141 Nguyễn Huệ, Bến Nghé, Quận 1, TP. Hồ Chí Minh",
    source: "booking_rapidapi",
    referencePriceVND: 2450000,
    priceUpdatedAt: "29/11/2026 22:00",
    visibilityStatus: "active",
    syncStatus: "succeeded",
    lastSyncedAt: "29/11 22:00",
    description:
      "Khách sạn di sản 5 sao ngay trung tâm phố đi bộ Nguyễn Huệ, TP. Hồ Chí Minh.",
    imageUrl: hotelSvgThumb("#1E3A8A", "#F59E0B", "Rex Sài Gòn"),
    history: [
      {
        id: "hhist-01-1",
        at: "29/11/2026 22:00",
        actor: "Hệ thống (mô phỏng)",
        action: "Đồng bộ cache Booking/RapidAPI thành công",
        note: "Cập nhật giá tham khảo/đêm: 2.450.000 đ",
      },
    ],
  },
  {
    id: "htl-02",
    name: "Hanoi La Siesta Central",
    stars: 4,
    location: "Hoàn Kiếm, Hà Nội",
    province: "Hà Nội",
    address: "1 Cầu Gỗ, Hàng Bạc, Hoàn Kiếm, Hà Nội",
    source: "booking_rapidapi",
    referencePriceVND: 1890000,
    priceUpdatedAt: "29/11/2026 22:00",
    visibilityStatus: "active",
    syncStatus: "succeeded",
    lastSyncedAt: "29/11 22:00",
    description:
      "Khách sạn boutique gần Hồ Hoàn Kiếm với tầm nhìn phố cổ.",
    imageUrl: hotelSvgThumb("#0F172A", "#38BDF8", "La Siesta"),
    history: [
      {
        id: "hhist-02-1",
        at: "29/11/2026 22:00",
        actor: "Hệ thống (mô phỏng)",
        action: "Đồng bộ cache Booking/RapidAPI thành công",
      },
    ],
  },
  {
    id: "htl-03",
    name: "Little Riverside Hội An",
    stars: 5,
    location: "Hội An, Quảng Nam",
    province: "Quảng Nam",
    address: "09 Phan Bội Châu, Cẩm Châu, Hội An, Quảng Nam",
    source: "booking_rapidapi",
    referencePriceVND: 3120000,
    priceUpdatedAt: "27/11/2026 22:00",
    visibilityStatus: "active",
    syncStatus: "failed",
    lastSyncedAt: "27/11 22:00",
    lastSyncError:
      "Timeout khi lấy giá mới từ RapidAPI (mô phỏng). Đang giữ dữ liệu cache cũ lúc 27/11/2026 22:00.",
    description:
      "Khu nghỉ dưỡng ven sông Hoài, vẫn đang hiển thị với dữ liệu cache từ lần đồng bộ trước.",
    imageUrl: hotelSvgThumb("#0E7490", "#FDE047", "Little Riverside"),
    history: [
      {
        id: "hhist-03-2",
        at: "29/11/2026 22:00",
        actor: "Hệ thống (mô phỏng)",
        action: "Đồng bộ cache thất bại — giữ dữ liệu cache cũ",
        note: "Timeout nguồn RapidAPI mô phỏng",
      },
      {
        id: "hhist-03-1",
        at: "27/11/2026 22:00",
        actor: "Hệ thống (mô phỏng)",
        action: "Đồng bộ cache Booking/RapidAPI thành công",
      },
    ],
  },
  {
    id: "htl-04",
    name: "Dalat Wonder Resort",
    stars: 4,
    location: "Đà Lạt, Lâm Đồng",
    province: "Lâm Đồng",
    address: "19 Hoa Hồng, Hồ Tuyền Lâm, Phường 4, Đà Lạt, Lâm Đồng",
    source: "manual",
    referencePriceVND: 1350000,
    priceUpdatedAt: "18/11/2026 09:15",
    visibilityStatus: "active",
    syncStatus: "never",
    lastSyncedAt: "18/11 09:15",
    description:
      "Khu nghỉ dưỡng nhập thủ công bởi quản trị viên; không bị ghi đè khi đồng bộ Booking/RapidAPI.",
    imageUrl: hotelSvgThumb("#166534", "#A3E635", "Dalat Wonder"),
    history: [
      {
        id: "hhist-04-1",
        at: "18/11/2026 09:15",
        actor: "Minh Anh",
        action: "Nhập thông tin khách sạn thủ công",
        note: "Giá tham khảo/đêm: 1.350.000 đ",
      },
    ],
  },
  {
    id: "htl-05",
    name: "Mường Thanh Luxury Đà Nẵng",
    stars: 5,
    location: "Sơn Trà, Đà Nẵng",
    province: "Đà Nẵng",
    address: "270 Võ Nguyên Giáp, Bắc Mỹ Phú, Ngũ Hành Sơn, Đà Nẵng",
    source: "booking_rapidapi",
    referencePriceVND: 1720000,
    priceUpdatedAt: "29/11/2026 22:00",
    visibilityStatus: "hidden",
    syncStatus: "succeeded",
    lastSyncedAt: "29/11 22:00",
    description:
      "Khách sạn ven biển Mỹ Khê, hiện đang Tạm ẩn theo quyết định kiểm duyệt nội dung.",
    imageUrl: hotelSvgThumb("#475569", "#94A3B8", "Mường Thanh"),
    history: [
      {
        id: "hhist-05-2",
        at: "30/11/2026 08:30",
        actor: "Minh Anh",
        action: "Chuyển trạng thái hiển thị sang Tạm ẩn",
        note: "Tạm ẩn trong thời gian đối chiếu thông tin đối tác.",
      },
      {
        id: "hhist-05-1",
        at: "29/11/2026 22:00",
        actor: "Hệ thống (mô phỏng)",
        action: "Đồng bộ cache Booking/RapidAPI thành công",
      },
    ],
  },
  {
    id: "htl-06",
    name: "Sapa Horizon Hotel",
    stars: 3,
    location: "Sa Pa, Lào Cai",
    province: "Lào Cai",
    address: "018 Phạm Xuân Huân, Sa Pa, Lào Cai",
    source: "booking_rapidapi",
    referencePriceVND: 980000,
    priceUpdatedAt: "29/11/2026 22:00",
    visibilityStatus: "active",
    syncStatus: "succeeded",
    lastSyncedAt: "29/11 22:00",
    description:
      "Khách sạn tầm nhìn dãy Hoàng Liên Sơn tại trung tâm thị xã Sa Pa.",
    imageUrl: hotelSvgThumb("#312E81", "#818CF8", "Sapa Horizon"),
    history: [
      {
        id: "hhist-06-1",
        at: "29/11/2026 22:00",
        actor: "Hệ thống (mô phỏng)",
        action: "Đồng bộ cache Booking/RapidAPI thành công",
      },
    ],
  },
  {
    id: "htl-07",
    name: "JW Marriott Phu Quoc Emerald Bay",
    stars: 5,
    location: "Phú Quốc, Kiên Giang",
    province: "Kiên Giang",
    address: "Bãi Khem, An Thới, Phú Quốc, Kiên Giang",
    source: "booking_rapidapi",
    referencePriceVND: null,
    priceUpdatedAt: null,
    visibilityStatus: "active",
    syncStatus: "never",
    lastSyncedAt: null,
    description:
      "Khu nghỉ dưỡng 5 sao tại Bãi Khem; hiện chưa có dữ liệu giá tham khảo từ lần đồng bộ đầu tiên.",
    imageUrl: hotelSvgThumb("#0369A1", "#38BDF8", "JW Marriott"),
    history: [
      {
        id: "hhist-07-1",
        at: "30/11/2026 10:00",
        actor: "Minh Anh",
        action: "Thêm vào danh sách theo dõi Booking/RapidAPI (chưa đồng bộ)",
      },
    ],
  },
  {
    id: "htl-08",
    name: "Ana Mandara Villas Dalat",
    stars: 5,
    location: "Đà Lạt, Lâm Đồng",
    province: "Lâm Đồng",
    address: "Lê Lai, Phường 5, Đà Lạt, Lâm Đồng",
    source: "manual",
    referencePriceVND: 2950000,
    priceUpdatedAt: "25/11/2026 14:10",
    visibilityStatus: "active",
    syncStatus: "never",
    lastSyncedAt: "25/11 14:10",
    description:
      "Quần thể biệt thự Pháp cổ nhập thủ công; dữ liệu được bảo toàn khi đồng bộ Booking.",
    imageUrl: hotelSvgThumb("#7C2D12", "#FDBA74", "Ana Mandara"),
    history: [
      {
        id: "hhist-08-1",
        at: "25/11/2026 14:10",
        actor: "Minh Anh",
        action: "Nhập thông tin khách sạn thủ công",
      },
    ],
  },
];
