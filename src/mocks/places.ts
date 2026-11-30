import { PLACE_PHOTOS } from "@/mocks/catalogPhotos";
import type { PlaceCheckInfo, PlaceItem, PlaceStatus } from "@/types/places";

export const MOCK_PLACES_REFERENCE_DATE = "2026-11-30";

/**
 * Compute check status from ISO date (YYYY-MM-DD) against mock reference date.
 * - `null` => "Chưa kiểm tra" (never treated as overdue).
 * - Exactly 90 days => NOT overdue (`daysSince > 90` is required for overdue).
 */
export function getPlaceCheckInfo(
  lastCheckedAt: string | null,
  referenceDate: string = MOCK_PLACES_REFERENCE_DATE
): PlaceCheckInfo {
  if (!lastCheckedAt) {
    return {
      isUnchecked: true,
      formattedDate: "Chưa kiểm tra",
      daysSince: null,
      isOverdue90: false,
    };
  }

  const [y, m, d] = lastCheckedAt.split("-").map(Number);
  const [ry, rm, rd] = referenceDate.split("-").map(Number);

  const checkedUtc = Date.UTC(y, m - 1, d);
  const refUtc = Date.UTC(ry, rm - 1, rd);
  const daysSince = Math.max(0, Math.floor((refUtc - checkedUtc) / 86_400_000));

  const dd = String(d).padStart(2, "0");
  const mm = String(m).padStart(2, "0");

  return {
    isUnchecked: false,
    formattedDate: `${dd}/${mm}/${y}`,
    daysSince,
    isOverdue90: daysSince > 90,
  };
}

export const PLACE_STATUS_TRANSITIONS: Record<
  PlaceStatus,
  Array<{ next: PlaceStatus; label: string }>
> = {
  draft: [{ next: "review", label: "Gửi duyệt" }],
  review: [
    { next: "published", label: "Duyệt & Hiển thị" },
    { next: "draft", label: "Trả về Nháp" },
  ],
  published: [{ next: "hidden", label: "Ngừng hiển thị" }],
  hidden: [
    { next: "published", label: "Hiển thị lại" },
    { next: "draft", label: "Chuyển về Nháp" },
  ],
};

const PLACE_FIXTURES: PlaceItem[] = [
  {
    id: "plc-01",
    name: "Chợ Bến Thành",
    location: "Quận 1, TP. Hồ Chí Minh",
    province: "TP. Hồ Chí Minh",
    address: "Đường Lê Lợi, Phường Bến Thành, Quận 1, TP. Hồ Chí Minh",
    category: "Chợ & mua sắm",
    status: "published",
    description:
      "Biểu tượng thương mại và ẩm thực truyền thống lâu đời tại trung tâm TP. Hồ Chí Minh.",
    images: [],
    coordinates: { lat: 10.7725, lng: 106.698 },
    openingHours: "06:00 – 22:00",
    ticketPriceVND: 0,
    dataSource: "Ban quản lý chợ & Cộng đồng",
    lastCheckedAt: "2026-11-12",
    revisions: [
      {
        id: "rev-1",
        actor: "Minh Anh",
        action: "Xác nhận giờ mở cửa mới",
        at: "12/11/2026 09:20",
        changes: [
          { field: "Giờ mở cửa", before: "06:00 – 21:00", after: "06:00 – 22:00" },
        ],
      },
      {
        id: "rev-2",
        actor: "Thảo Vy",
        action: "Xuất bản địa điểm",
        at: "02/10/2026 14:10",
        changes: [
          { field: "Trạng thái", before: "Chờ duyệt", after: "Đang hiển thị" },
        ],
      },
    ],
  },
  {
    id: "plc-02",
    name: "Hồ Hoàn Kiếm",
    location: "Hoàn Kiếm, Hà Nội",
    province: "Hà Nội",
    address: "Phố Đinh Tiên Hoàng, Quận Hoàn Kiếm, Hà Nội",
    category: "Danh lam",
    status: "published",
    description: "Hồ nước ngọt tự nhiên gắn liền với Tháp Rùa, cầu Thê Húc và khu phố cổ.",
    images: [],
    coordinates: { lat: 21.0288, lng: 105.8525 },
    openingHours: "Cả ngày (24/7)",
    ticketPriceVND: 0,
    dataSource: "OpenStreetMap + Biên tập viên",
    lastCheckedAt: "2026-07-03", // 150 days before 2026-11-30
    revisions: [
      {
        id: "rev-3",
        actor: "Hoàng Nam",
        action: "Kiểm tra tọa độ bản đồ",
        at: "03/07/2026 16:40",
        changes: [
          { field: "Tọa độ", before: "21.0280, 105.8510", after: "21.0288, 105.8525" },
        ],
        reportRef: {
          code: "RP-1984",
          summary: "Báo cáo lệch ghim vị trí cầu Thê Húc",
        },
      },
    ],
  },
  {
    id: "plc-03",
    name: "Phố cổ Hội An",
    location: "Hội An, Quảng Nam",
    province: "Quảng Nam",
    address: "Phường Minh An, Thành phố Hội An, Quảng Nam",
    category: "Di sản",
    status: "review",
    description: "Đô thị cổ được UNESCO công nhận với kiến trúc đèn lồng và ẩm thực đặc sắc.",
    images: [],
    coordinates: { lat: 15.8801, lng: 108.338 },
    openingHours: "07:00 – 22:00",
    ticketPriceVND: 80000,
    dataSource: "Trung tâm Di sản Hội An",
    lastCheckedAt: "2026-11-28",
    revisions: [
      {
        id: "rev-4",
        actor: "Minh Anh",
        action: "Gửi duyệt cập nhật giá vé tham quan",
        at: "28/11/2026 11:15",
        changes: [
          { field: "Giá vé", before: "Chưa có dữ liệu", after: "80.000 đ" },
          { field: "Trạng thái", before: "Nháp", after: "Chờ duyệt" },
        ],
      },
    ],
  },
  {
    id: "plc-04",
    name: "Bà Nà Hills",
    location: "Hòa Vang, Đà Nẵng",
    province: "Đà Nẵng",
    address: "Thôn An Sơn, Xã Hòa Ninh, Huyện Hòa Vang, Đà Nẵng",
    category: "Khu vui chơi",
    status: "hidden",
    description: "Quần thể du lịch nghỉ dưỡng trên đỉnh Núi Chúa nổi tiếng với Cầu Vàng.",
    images: [],
    coordinates: { lat: 15.9977, lng: 107.9881 },
    openingHours: "08:00 – 17:00",
    ticketPriceVND: 900000,
    dataSource: "Đối tác Sun World",
    lastCheckedAt: "2026-08-15", // 107 days
    revisions: [
      {
        id: "rev-5",
        actor: "Thảo Vy",
        action: "Tạm ngừng hiển thị để cập nhật bảo trì cáp treo",
        at: "15/08/2026 10:00",
        changes: [
          { field: "Trạng thái", before: "Đang hiển thị", after: "Ngừng hiển thị" },
        ],
      },
    ],
  },
  {
    id: "plc-05",
    name: "Chợ đêm Đà Lạt",
    location: "Phường 1, Lâm Đồng",
    province: "Lâm Đồng",
    address: "Đường Nguyễn Thị Minh Khai, Phường 1, Đà Lạt, Lâm Đồng",
    category: "Ẩm thực",
    status: "published",
    description: "Khu ẩm thực đêm sầm uất với bánh tráng nướng, sữa đậu nành nóng và đồ len.",
    images: [],
    coordinates: { lat: 11.9424, lng: 108.4368 },
    openingHours: "17:00 – 23:30",
    ticketPriceVND: 0,
    dataSource: "Cộng đồng du lịch",
    lastCheckedAt: "2026-10-21",
    revisions: [
      {
        id: "rev-6",
        actor: "Minh Anh",
        action: "Cập nhật ảnh bìa mới",
        at: "21/10/2026 19:30",
      },
    ],
  },
  {
    id: "plc-06",
    name: "Vịnh Hạ Long",
    location: "Hạ Long, Quảng Ninh",
    province: "Quảng Ninh",
    address: "Thành phố Hạ Long, Tỉnh Quảng Ninh",
    category: "Danh lam",
    status: "published",
    description: "Di sản thiên nhiên thế giới với hàng nghìn đảo đá vôi kỳ vĩ trên vịnh.",
    images: [],
    coordinates: { lat: 20.9101, lng: 107.1839 },
    openingHours: "06:30 – 18:00",
    ticketPriceVND: 290000,
    dataSource: "Ban quản lý Vịnh Hạ Long",
    lastCheckedAt: "2026-08-26", // 96 days
    revisions: [
      {
        id: "rev-7",
        actor: "Hoàng Nam",
        action: "Kiểm tra tuyến tàu tham quan",
        at: "26/08/2026 08:45",
      },
    ],
  },
  {
    id: "plc-07",
    name: "Cà phê Giảng",
    location: "Hoàn Kiếm, Hà Nội",
    province: "Hà Nội",
    address: "39 Nguyễn Hữu Huân, Lý Thái Tổ, Hoàn Kiếm, Hà Nội",
    category: "Ẩm thực",
    status: "draft",
    description: "Quán cà phê trứng truyền thống ra đời từ năm 1946 tại khu phố cổ Hà Nội.",
    images: [],
    coordinates: null,
    openingHours: null,
    ticketPriceVND: null, // Chưa có dữ liệu (khác với 0đ)
    dataSource: "Đề xuất từ AI Curated",
    lastCheckedAt: null, // Chưa kiểm tra
    revisions: [
      {
        id: "rev-8",
        actor: "Thảo Vy",
        action: "Tạo bản nháp địa điểm mới",
        at: "29/11/2026 15:05",
      },
    ],
  },
  {
    id: "plc-08",
    name: "Mũi Né",
    location: "Phan Thiết, Bình Thuận",
    province: "Bình Thuận",
    address: "Phường Mũi Né, Thành phố Phan Thiết, Bình Thuận",
    category: "Bãi biển",
    status: "published",
    description: "Thủ phủ resort với đồi cát bay, bãi biển dài và làng chài yên bình.",
    images: [],
    coordinates: { lat: 10.9333, lng: 108.2872 },
    openingHours: "Cả ngày (24/7)",
    ticketPriceVND: 0,
    dataSource: "Biên tập viên nội bộ",
    lastCheckedAt: "2026-09-30",
    revisions: [
      {
        id: "rev-9",
        actor: "Minh Anh",
        action: "Kiểm tra thông tin mùa gió lặng",
        at: "30/09/2026 13:20",
      },
    ],
  },
  {
    id: "plc-09",
    name: "Cố đô Huế — Đại Nội",
    location: "Thành phố Huế, Thừa Thiên Huế",
    province: "Thừa Thiên Huế",
    address: "Đường 23/8, Phường Thuận Hòa, Thành phố Huế",
    category: "Di sản",
    status: "published",
    description: "Quần thể di tích triều Nguyễn với Ngọ Môn, Điện Thái Hòa và Tử Cấm Thành.",
    images: [],
    coordinates: { lat: 16.4698, lng: 107.578 },
    openingHours: "07:00 – 17:30",
    ticketPriceVND: 200000,
    dataSource: "Trung tâm Bảo tồn Di tích Cố đô Huế",
    lastCheckedAt: "2026-09-01", // Exactly 90 days => NOT overdue
    revisions: [
      {
        id: "rev-10",
        actor: "Hoàng Nam",
        action: "Kiểm tra mốc tròn 90 ngày",
        at: "01/09/2026 10:00",
      },
    ],
  },
  {
    id: "plc-10",
    name: "Làng nổi Tân Lập",
    location: "Mộc Hóa, Long An",
    province: "Long An",
    address: "Quốc lộ 62, Xã Tân Lập, Huyện Mộc Hóa, Long An",
    category: "Danh lam",
    status: "review",
    description: "Rừng tràm nguyên sinh và con đường xuyên rừng đặc trưng vùng Đồng Tháp Mười.",
    images: [],
    coordinates: { lat: 10.7429, lng: 105.9733 },
    openingHours: "07:30 – 17:00",
    ticketPriceVND: 70000,
    dataSource: "Cộng đồng du lịch",
    lastCheckedAt: "2026-08-31", // 91 days => Overdue
    revisions: [
      {
        id: "rev-11",
        actor: "Thảo Vy",
        action: "Đề xuất duyệt bổ sung ảnh đường xuyên tràm",
        at: "31/08/2026 14:12",
      },
    ],
  },
  {
    id: "plc-11",
    name: "Bãi Sao Phú Quốc",
    location: "An Thới, Kiên Giang",
    province: "Kiên Giang",
    address: "Ấp Bãi Sao, Phường An Thới, Phú Quốc, Kiên Giang",
    category: "Bãi biển",
    status: "published",
    description: "Bãi biển cát trắng mịn và làn nước trong xanh phía Nam đảo Phú Quốc.",
    images: [],
    coordinates: { lat: 10.0567, lng: 104.0337 },
    openingHours: "Cả ngày (24/7)",
    ticketPriceVND: 0,
    dataSource: "Biên tập viên nội bộ",
    lastCheckedAt: "2026-10-15",
    revisions: [
      {
        id: "rev-12",
        actor: "Minh Anh",
        action: "Cập nhật đánh giá tiện ích bãi tắm",
        at: "15/10/2026 16:00",
        reportRef: {
          code: "RP-2039",
          summary: "Báo cáo giá vé giữ xe tại bãi biển",
        },
      },
    ],
  },
  {
    id: "plc-12",
    name: "Bún chả Hương Liên",
    location: "Hai Bà Trưng, Hà Nội",
    province: "Hà Nội",
    address: "24 Lê Văn Hưu, Phạm Đình Hổ, Hai Bà Trưng, Hà Nội",
    category: "Ẩm thực",
    status: "draft",
    description: "Địa điểm ẩm thực nổi tiếng với món bún chả truyền thống Hà Nội.",
    images: [],
    coordinates: { lat: 21.0181, lng: 105.8535 },
    openingHours: "08:00 – 20:30",
    ticketPriceVND: null,
    dataSource: "Biên tập viên nội bộ",
    lastCheckedAt: null,
    revisions: [
      {
        id: "rev-13",
        actor: "Minh Anh",
        action: "Lưu nháp từ danh sách đề xuất",
        at: "30/11/2026 08:30",
      },
    ],
  },
  {
    id: "plc-13",
    name: "Động Phong Nha",
    location: "Bố Trạch, Quảng Bình",
    province: "Quảng Bình",
    address: "Sơn Trạch, Bố Trạch, Quảng Bình",
    category: "Danh lam",
    status: "published",
    description: "Hệ thống hang động đá vôi nổi tiếng thuộc Vườn quốc gia Phong Nha - Kẻ Bàng (dữ liệu mẫu).",
    images: [],
    coordinates: { lat: 17.5819, lng: 106.2836 },
    openingHours: "07:30 – 16:30",
    ticketPriceVND: 150000,
    dataSource: "Sở Du lịch Quảng Bình",
    lastCheckedAt: "2026-11-18",
    revisions: [
      {
        id: "rev-14",
        actor: "Minh Anh",
        action: "Kiểm tra thông tin định kỳ",
        at: "18/11/2026 10:00",
      },
    ],
  },
  {
    id: "plc-14",
    name: "Tháp Bà Ponagar",
    location: "Nha Trang, Khánh Hòa",
    province: "Khánh Hòa",
    address: "61 Hai Tháng Tư, Vĩnh Phước, Nha Trang, Khánh Hòa",
    category: "Di sản",
    status: "published",
    description: "Quần thể kiến trúc Chăm Pa cổ kính nằm trên đồi Cù Lao bên sông Cái (dữ liệu mẫu).",
    images: [],
    coordinates: { lat: 12.2654, lng: 109.1956 },
    openingHours: "06:00 – 17:30",
    ticketPriceVND: 30000,
    dataSource: "Ban quản lý di tích Khánh Hòa",
    lastCheckedAt: "2026-08-10",
    revisions: [
      {
        id: "rev-15",
        actor: "Minh Anh",
        action: "Cập nhật giá vé tham quan mẫu",
        at: "10/08/2026 14:20",
      },
    ],
  },
  {
    id: "plc-15",
    name: "Nhà thờ Đức Bà Sài Gòn",
    location: "Quận 1, TP. Hồ Chí Minh",
    province: "TP. Hồ Chí Minh",
    address: "01 Công xã Paris, Bến Nghé, Quận 1, TP. Hồ Chí Minh",
    category: "Di sản",
    status: "review",
    description: "Công trình kiến trúc cổ đặc trưng tại trung tâm TP. Hồ Chí Minh (dữ liệu mẫu).",
    images: [],
    coordinates: { lat: 10.7798, lng: 106.699 },
    openingHours: "08:00 – 17:00",
    ticketPriceVND: 0,
    dataSource: "Cộng đồng",
    lastCheckedAt: "2026-11-25",
    revisions: [
      {
        id: "rev-16",
        actor: "Minh Anh",
        action: "Gửi duyệt hồ sơ địa điểm",
        at: "25/11/2026 11:15",
      },
    ],
  },
  {
    id: "plc-16",
    name: "Khu du lịch Suối Tiên",
    location: "TP. Thủ Đức, TP. Hồ Chí Minh",
    province: "TP. Hồ Chí Minh",
    address: "120 Xa lộ Hà Nội, Tân Phú, TP. Thủ Đức, TP. Hồ Chí Minh",
    category: "Khu vui chơi",
    status: "hidden",
    description: "Công viên giải trí chủ đề văn hóa dân gian (dữ liệu mẫu, đang tạm ẩn để cập nhật).",
    images: [],
    coordinates: { lat: 10.8662, lng: 106.8031 },
    openingHours: "08:00 – 17:00",
    ticketPriceVND: 150000,
    dataSource: "Đối tác địa phương",
    lastCheckedAt: "2026-09-20",
    revisions: [
      {
        id: "rev-17",
        actor: "Minh Anh",
        action: "Chuyển sang Ngừng hiển thị để rà soát giá vé",
        at: "20/09/2026 15:40",
      },
    ],
  },
  {
    id: "plc-17",
    name: "Chợ nổi Cái Răng",
    location: "Cái Răng, Cần Thơ",
    province: "Cần Thơ",
    address: "46 Hai Bà Trưng, Lê Bình, Cái Răng, Cần Thơ",
    category: "Chợ & mua sắm",
    status: "published",
    description: "Chợ nổi truyền thống đặc trưng vùng sông nước Đồng bằng sông Cửu Long (dữ liệu mẫu).",
    images: [],
    coordinates: { lat: 10.0044, lng: 105.7478 },
    openingHours: "05:00 – 09:00",
    ticketPriceVND: 0,
    dataSource: "Sở VHTTDL Cần Thơ",
    lastCheckedAt: "2026-11-05",
    revisions: [
      {
        id: "rev-18",
        actor: "Minh Anh",
        action: "Kiểm tra khung giờ họp chợ buổi sáng",
        at: "05/11/2026 07:30",
      },
    ],
  },
  {
    id: "plc-18",
    name: "Bánh mì Phượng Hội An",
    location: "Hội An, Quảng Nam",
    province: "Quảng Nam",
    address: "2B Phan Chu Trinh, Cẩm Châu, Hội An, Quảng Nam",
    category: "Ẩm thực",
    status: "published",
    description: "Quán bánh mì nổi tiếng tại phố cổ Hội An (dữ liệu mẫu).",
    images: [],
    coordinates: { lat: 15.8785, lng: 108.3321 },
    openingHours: "06:30 – 21:30",
    ticketPriceVND: null,
    dataSource: "Cộng đồng",
    lastCheckedAt: "2026-08-20",
    revisions: [
      {
        id: "rev-19",
        actor: "Minh Anh",
        action: "Cập nhật địa chỉ chi tiết",
        at: "20/08/2026 12:10",
      },
    ],
  },
  {
    id: "plc-19",
    name: "Bãi Dài Cam Ranh",
    location: "Cam Lâm, Khánh Hòa",
    province: "Khánh Hòa",
    address: "Nguyễn Tất Thành, Cam Hải Đông, Cam Lâm, Khánh Hòa",
    category: "Bãi biển",
    status: "draft",
    description: "Bãi biển cát trắng trải dài gần sân bay Cam Ranh (dữ liệu mẫu chưa kiểm tra).",
    images: [],
    coordinates: { lat: 12.0628, lng: 109.2089 },
    openingHours: null,
    ticketPriceVND: 0,
    dataSource: "Biên tập viên nội bộ",
    lastCheckedAt: null,
    revisions: [
      {
        id: "rev-20",
        actor: "Minh Anh",
        action: "Tạo bản nháp địa điểm mới",
        at: "29/11/2026 16:45",
      },
    ],
  },
  {
    id: "plc-20",
    name: "Đỉnh Fansipan",
    location: "Sa Pa, Lào Cai",
    province: "Lào Cai",
    address: "Hoàng Liên, Sa Pa, Lào Cai",
    category: "Danh lam",
    status: "review",
    description: "Đỉnh núi cao nhất Đông Dương thuộc dãy Hoàng Liên Sơn (dữ liệu mẫu).",
    images: [],
    coordinates: { lat: 22.3033, lng: 103.775 },
    openingHours: "07:30 – 17:30",
    ticketPriceVND: 800000,
    dataSource: "Đối tác địa phương",
    lastCheckedAt: "2026-11-22",
    revisions: [
      {
        id: "rev-21",
        actor: "Minh Anh",
        action: "Gửi duyệt thông tin cáp treo & giờ mở cửa mẫu",
        at: "22/11/2026 09:05",
      },
    ],
  },
];

export const MOCK_PLACES: PlaceItem[] = PLACE_FIXTURES.map((place) => {
 const photos = PLACE_PHOTOS[place.id] ?? [];
 return { ...place, imageUrl: photos[0]?.url, imageCredit: photos[0]?.credit,
  images: photos.map((photo, i) => ({ id: `${place.id}-photo-${i + 1}`, url: photo.url, caption: photo.caption, credit: photo.credit })) };
});
