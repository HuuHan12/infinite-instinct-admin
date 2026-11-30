import type {
  PlaceReportErrorType,
  PlaceReportItem,
  PlaceReportStatus,
} from "@/types/placeReports";

export const MOCK_REPORTS_REFERENCE_NOW_ISO = "2026-11-30T21:39:00+07:00";

export const REPORT_ERROR_TYPE_LABELS: Record<PlaceReportErrorType, string> = {
  wrong_hours: "Sai giờ mở cửa",
  wrong_location: "Sai vị trí",
  wrong_price: "Sai giá vé",
  closed: "Đã đóng cửa",
  other: "Thông tin khác",
};

export const REPORT_STATUS_LABELS: Record<PlaceReportStatus, string> = {
  pending: "Chờ xử lý",
  in_progress: "Đang xử lý",
  resolved: "Đã xử lý",
  dismissed: "Bỏ qua",
};

export function getReportStatusBadgeVariant(status: PlaceReportStatus) {
  if (status === "pending") return "warning" as const;
  if (status === "in_progress") return "default" as const;
  if (status === "resolved") return "success" as const;
  return "secondary" as const;
}

/**
 * Overdue 48h warning ONLY applies to unfinished reports (`pending` or `in_progress`).
 * Strictly > 48 hours from `submittedAtIso` to `referenceNowIso`.
 */
export function isReportOverdue48h(
  report: Pick<PlaceReportItem, "status" | "submittedAtIso">,
  referenceNowIso: string = MOCK_REPORTS_REFERENCE_NOW_ISO
): boolean {
  if (report.status === "resolved" || report.status === "dismissed") {
    return false;
  }
  const submittedMs = Date.parse(report.submittedAtIso);
  const refMs = Date.parse(referenceNowIso);
  if (Number.isNaN(submittedMs) || Number.isNaN(refMs)) return false;
  const elapsedHours = (refMs - submittedMs) / 3_600_000;
  return elapsedHours > 48;
}

const evidenceSvg = (bg: string, accent: string, label: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260"><rect width="400" height="260" fill="${bg}"/><rect x="24" y="24" width="352" height="212" rx="12" fill="${accent}" opacity="0.22"/><text x="36" y="138" font-family="sans-serif" font-size="20" font-weight="600" fill="#ffffff">${label}</text></svg>`
  )}`;

export const INITIAL_PLACE_REPORTS: PlaceReportItem[] = [
  {
    id: "rep-2058",
    code: "#R-2058",
    placeId: "plc-01",
    placeName: "Chợ Bến Thành",
    placeLocation: "Quận 1, TP. Hồ Chí Minh",
    errorType: "wrong_hours",
    status: "pending",
    reporterUsername: "user_lan92",
    reporterInitials: "UL",
    reporterTotalReports: 14,
    reporterAcceptedReports: 11,
    description:
      "Chợ đóng cửa lúc 18:00, không mở đến 22:00 như trên ứng dụng. Tôi đến lúc 18:30 các sạp bên trong đã đóng.",
    evidenceImages: [
      {
        id: "ev-2058-1",
        url: evidenceSvg("#1E293B", "#38BDF8", "Cổng chợ 18:30"),
        caption: "Ảnh chụp khu sạp bên trong lúc 18:30",
      },
      {
        id: "ev-2058-2",
        url: evidenceSvg("#0F172A", "#F59E0B", "Bảng giờ 06:00-18:00"),
        caption: "Bảng thông báo giờ hoạt động tại cổng",
      },
    ],
    suggested: {
      openingHours: "06:00 – 18:00",
    },
    submittedAtIso: "2026-11-30T18:42:00+07:00",
    submittedDisplayLabel: "18:42 hôm nay",
    submittedFullLabel: "18:42 30/11/2026",
    internalNote: "",
    history: [
      {
        id: "hist-2058-1",
        at: "30/11/2026 18:42",
        actor: "user_lan92",
        action: "Gửi báo cáo thông tin sai",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "rep-2057",
    code: "#R-2057",
    placeId: "plc-02",
    placeName: "Hồ Hoàn Kiếm",
    placeLocation: "Hoàn Kiếm, Hà Nội",
    errorType: "wrong_location",
    status: "pending",
    reporterUsername: "tuan.ng",
    reporterInitials: "TN",
    reporterTotalReports: 6,
    reporterAcceptedReports: 5,
    description:
      "Ghim bản đồ hiện đang lệch về phía phố Hàng Khay, cần dịch chuyển nhẹ lên khu vực Tháp Bút - Đền Ngọc Sơn.",
    evidenceImages: [
      {
        id: "ev-2057-1",
        url: evidenceSvg("#1E3A8A", "#60A5FA", "Vị trí ghim trên bản đồ"),
        caption: "Ảnh chụp màn hình tọa độ thực tế",
      },
    ],
    suggested: {
      coordinates: { lat: 21.0289, lng: 105.8525 },
      address: "Đinh Tiên Hoàng, Hoàn Kiếm, Hà Nội",
    },
    submittedAtIso: "2026-11-30T17:10:00+07:00",
    submittedDisplayLabel: "17:10 hôm nay",
    submittedFullLabel: "17:10 30/11/2026",
    internalNote: "",
    history: [
      {
        id: "hist-2057-1",
        at: "30/11/2026 17:10",
        actor: "tuan.ng",
        action: "Gửi báo cáo sai vị trí",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "rep-2056",
    code: "#R-2056",
    placeId: "plc-03",
    placeName: "Phố cổ Hội An",
    placeLocation: "Hội An, Quảng Nam",
    errorType: "wrong_price",
    status: "in_progress",
    reporterUsername: "hoa_tran",
    reporterInitials: "HT",
    reporterTotalReports: 9,
    reporterAcceptedReports: 7,
    description:
      "Vé tham quan phố cổ đối với khách quốc tế là 120.000 đ, khách Việt Nam 80.000 đ, hiện đang ghi chung 120.000 đ.",
    evidenceImages: [],
    suggested: {
      ticketPriceVND: 80000,
    },
    submittedAtIso: "2026-11-30T15:28:00+07:00",
    submittedDisplayLabel: "15:28 hôm nay",
    submittedFullLabel: "15:28 30/11/2026",
    internalNote: "Đang đối chiếu bảng giá vé mới nhất từ Ban quản lý di sản Hội An.",
    history: [
      {
        id: "hist-2056-2",
        at: "30/11/2026 16:05",
        actor: "Minh Anh",
        action: "Tiếp nhận xử lý báo cáo",
        note: "Đang đối chiếu bảng giá vé mới nhất từ Ban quản lý di sản Hội An.",
        statusAfter: "in_progress",
      },
      {
        id: "hist-2056-1",
        at: "30/11/2026 15:28",
        actor: "hoa_tran",
        action: "Gửi báo cáo sai giá vé",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "rep-2055",
    code: "#R-2055",
    placeId: "plc-12",
    placeName: "Bún chả Hương Liên",
    placeLocation: "Hai Bà Trưng, Hà Nội",
    errorType: "closed",
    status: "pending",
    reporterUsername: "khanhvu",
    reporterInitials: "KV",
    reporterTotalReports: 3,
    reporterAcceptedReports: 2,
    description:
      "Quán đang treo biển tạm sửa chữa mặt tiền trong tuần này, khách đến không phục vụ tại chỗ.",
    evidenceImages: [
      {
        id: "ev-2055-1",
        url: evidenceSvg("#334155", "#F97316", "Biển tạm đóng sửa chữa"),
        caption: "Ảnh chụp mặt tiền quán",
      },
    ],
    suggested: {
      closedNote: "Người báo cáo cho biết quán tạm đóng cửa sửa chữa",
    },
    submittedAtIso: "2026-11-28T10:15:00+07:00",
    submittedDisplayLabel: "28/11",
    submittedFullLabel: "10:15 28/11/2026",
    internalNote: "",
    history: [
      {
        id: "hist-2055-1",
        at: "28/11/2026 10:15",
        actor: "khanhvu",
        action: "Gửi báo cáo đã đóng cửa",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "rep-2054",
    code: "#R-2054",
    placeId: "plc-05",
    placeName: "Chợ đêm Đà Lạt",
    placeLocation: "Phường 1, Lâm Đồng",
    errorType: "wrong_hours",
    status: "pending",
    reporterUsername: "quynh.le",
    reporterInitials: "QL",
    reporterTotalReports: 5,
    reporterAcceptedReports: 4,
    description:
      "Cuối tuần chợ đêm hoạt động muộn hơn ngày thường khá nhiều, du khách vẫn đi lại đông sau nửa đêm.",
    evidenceImages: [],
    // Intentionally NO suggested value: free-text only, must NOT infer openingHours!
    submittedAtIso: "2026-11-27T19:00:00+07:00",
    submittedDisplayLabel: "27/11",
    submittedFullLabel: "19:00 27/11/2026",
    internalNote: "",
    history: [
      {
        id: "hist-2054-1",
        at: "27/11/2026 19:00",
        actor: "quynh.le",
        action: "Gửi báo cáo sai giờ mở cửa",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "rep-2053",
    code: "#R-2053",
    placeId: "plc-07",
    placeName: "Cà phê Giảng",
    placeLocation: "Hoàn Kiếm, Hà Nội",
    errorType: "wrong_hours",
    status: "pending",
    reporterUsername: "minhduc",
    reporterInitials: "MD",
    reporterTotalReports: 8,
    reporterAcceptedReports: 6,
    description: "Quán mở từ 07:00 sáng, hiện tại trên app ghi 07:30.",
    evidenceImages: [],
    suggested: {
      openingHours: "07:00 – 22:00",
    },
    submittedAtIso: "2026-11-29T14:20:00+07:00",
    submittedDisplayLabel: "29/11",
    submittedFullLabel: "14:20 29/11/2026",
    internalNote: "",
    history: [
      {
        id: "hist-2053-1",
        at: "29/11/2026 14:20",
        actor: "minhduc",
        action: "Gửi báo cáo sai giờ mở cửa",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "rep-2052",
    code: "#R-2052",
    placeId: "plc-09",
    placeName: "Cố đô Huế — Đại Nội",
    placeLocation: "TP. Huế, Thừa Thiên Huế",
    errorType: "wrong_price",
    status: "pending",
    reporterUsername: "anh_khoa",
    reporterInitials: "AK",
    reporterTotalReports: 4,
    reporterAcceptedReports: 3,
    description: "Giá vé tham quan Đại Nội đã điều chỉnh lên 200.000 đ/người lớn.",
    evidenceImages: [],
    suggested: {
      ticketPriceVND: 200000,
    },
    submittedAtIso: "2026-11-29T09:10:00+07:00",
    submittedDisplayLabel: "29/11",
    submittedFullLabel: "09:10 29/11/2026",
    internalNote: "",
    history: [
      {
        id: "hist-2052-1",
        at: "29/11/2026 09:10",
        actor: "anh_khoa",
        action: "Gửi báo cáo sai giá vé",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "rep-2051",
    code: "#R-2051",
    placeId: "plc-08",
    placeName: "Mũi Né",
    placeLocation: "Phan Thiết, Bình Thuận",
    errorType: "other",
    status: "pending",
    reporterUsername: "linh.pham",
    reporterInitials: "LP",
    reporterTotalReports: 2,
    reporterAcceptedReports: 1,
    description: "Đoạn đường ven biển đang thi công nên lối vào bãi tắm chính có thay đổi nhẹ.",
    evidenceImages: [],
    submittedAtIso: "2026-11-30T11:05:00+07:00",
    submittedDisplayLabel: "11:05 hôm nay",
    submittedFullLabel: "11:05 30/11/2026",
    internalNote: "",
    history: [
      {
        id: "hist-2051-1",
        at: "30/11/2026 11:05",
        actor: "linh.pham",
        action: "Gửi báo cáo thông tin khác",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "rep-2049",
    code: "#R-2049",
    placeId: "plc-06",
    placeName: "Vịnh Hạ Long",
    placeLocation: "Hạ Long, Quảng Ninh",
    errorType: "wrong_price",
    status: "resolved",
    reporterUsername: "hoang_nam",
    reporterInitials: "HN",
    reporterTotalReports: 12,
    reporterAcceptedReports: 10,
    description: "Giá vé tham quan tuyến 1 là 290.000 đ.",
    evidenceImages: [],
    suggested: {
      ticketPriceVND: 290000,
    },
    submittedAtIso: "2026-11-26T16:00:00+07:00",
    submittedDisplayLabel: "26/11",
    submittedFullLabel: "16:00 26/11/2026",
    internalNote: "Đã xác minh biểu phí tuyến 1 từ Cảng tàu khách quốc tế Hạ Long.",
    resolutionReason: "Đã cập nhật giá vé 290.000 đ cho Vịnh Hạ Long",
    editedFromReport: true,
    history: [
      {
        id: "hist-2049-2",
        at: "27/11/2026 09:30",
        actor: "Minh Anh",
        action: "Đánh dấu đã xử lý",
        note: "Đã cập nhật giá vé 290.000 đ cho Vịnh Hạ Long",
        statusAfter: "resolved",
      },
      {
        id: "hist-2049-1",
        at: "26/11/2026 16:00",
        actor: "hoang_nam",
        action: "Gửi báo cáo sai giá vé",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "rep-2047",
    code: "#R-2047",
    placeId: "plc-11",
    placeName: "Bãi Sao Phú Quốc",
    placeLocation: "Phú Quốc, Kiên Giang",
    errorType: "closed",
    status: "dismissed",
    reporterUsername: "anon_user",
    reporterInitials: "AU",
    reporterTotalReports: 3,
    reporterAcceptedReports: 0,
    description: "Bãi biển đóng cửa không cho vào.",
    evidenceImages: [],
    submittedAtIso: "2026-11-20T08:45:00+07:00",
    submittedDisplayLabel: "20/11",
    submittedFullLabel: "08:45 20/11/2026",
    internalNote: "Đã kiểm tra thực tế, bãi biển vẫn mở cửa bình thường, chỉ tạm cấm tắm khu vực sóng lớn buổi sáng.",
    dismissReason: "Thông tin không chính xác — bãi biển vẫn mở cửa đón khách bình thường.",
    history: [
      {
        id: "hist-2047-2",
        at: "20/11/2026 14:15",
        actor: "Minh Anh",
        action: "Bỏ qua báo cáo",
        note: "Thông tin không chính xác — bãi biển vẫn mở cửa đón khách bình thường.",
        statusAfter: "dismissed",
      },
      {
        id: "hist-2047-1",
        at: "20/11/2026 08:45",
        actor: "anon_user",
        action: "Gửi báo cáo đã đóng cửa",
        statusAfter: "pending",
      },
    ],
  },
];
