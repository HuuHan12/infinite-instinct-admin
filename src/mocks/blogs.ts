import type { BlogPostItem, BlogStatus } from "@/types/blogs";

export const MOCK_BLOGS_REFERENCE_NOW_ISO = "2026-11-30T23:00:00+07:00";

export const BLOG_STATUS_LABELS: Record<BlogStatus, string> = {
  pending: "Chờ duyệt",
  published: "Đã đăng",
  hidden: "Đã ẩn",
};

export function getBlogStatusBadgeVariant(status: BlogStatus) {
  if (status === "pending") return "warning" as const;
  if (status === "published") return "success" as const;
  return "secondary" as const;
}

/**
 * Consistent reading-time calculation (~180 Vietnamese words/minute).
 * Returns 0 when content is empty.
 */
export function computeReadingMinutes(content: string): number {
  const trimmed = content.trim();
  if (!trimmed) return 0;
  const wordCount = trimmed.split(/\s+/).length;
  return Math.max(1, Math.ceil(wordCount / 180));
}

const coverSvg = (bg: string, accent: string, label: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="300" viewBox="0 0 640 300"><rect width="640" height="300" fill="${bg}"/><path d="M0 240 L160 140 L310 210 L460 120 L640 240 L640 300 L0 300 Z" fill="${accent}" opacity="0.35"/><text x="320" y="152" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="600" fill="#475569">${label}</text></svg>`
  )}`;

export const INITIAL_BLOG_POSTS: BlogPostItem[] = [
  {
    id: "blg-01",
    title: "3 ngày 2 đêm ở Hà Giang mùa hoa tam giác mạch",
    authorUsername: "phuong.dl",
    authorInitials: "PD",
    topic: "Kinh nghiệm du lịch",
    tags: ["Hà Giang", "Đồng Văn", "Mã Pì Lèng"],
    coverImageUrl: coverSvg(
      "#EBF2FA",
      "#93C5FD",
      "ẢNH BÌA · RUỘNG BẬC THANG HÀ GIANG"
    ),
    coverCaption: "Ruộng bậc thang và hoa tam giác mạch tại Đồng Văn",
    content: [
      "Chúng mình xuất phát từ Hà Nội lúc 22 giờ bằng xe giường nằm, đến thành phố Hà Giang khi trời vừa hửng sáng. Thuê xe máy ngay gần bến, giá khoảng 250.000 đ một ngày.",
      "Ngày thứ hai là cung đẹp nhất: đèo Mã Pì Lèng với sông Nho Quế xanh ngọc phía dưới. Nên dừng ở điểm ngắm trước 9 giờ để tránh đông.",
      "Hoa tam giác mạch nở rộ quanh Đồng Văn vào cuối tháng 11, những cánh đồng hồng tím trải dài theo sườn núi đá. Nếu đi theo nhóm 4 người, chi phí ăn ở và thuê xe cho cả hành trình 3 ngày 2 đêm dao động khoảng 2.400.000 đ/người.",
      "Buổi tối ở phố cổ Đồng Văn khá lạnh, nhiệt độ xuống khoảng 12–14 độ C nên nhớ mang áo giữ nhiệt và găng tay chống gió khi chạy đèo sáng sớm.",
    ].join("\n\n"),
    status: "pending",
    submittedAtIso: "2026-11-30T16:05:00+07:00",
    submittedDisplayLabel: "30/11 16:05",
    submittedFullLabel: "30/11/2026",
    internalNote: "",
    history: [
      {
        id: "bhist-01-1",
        at: "30/11/2026 16:05",
        actor: "phuong.dl",
        action: "Gửi bài viết chờ duyệt",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "blg-02",
    title: "Ăn gì ở chợ đêm Phú Quốc với 300.000 đ",
    authorUsername: "bao.tran",
    authorInitials: "BT",
    topic: "Ẩm thực",
    tags: ["Phú Quốc", "Chợ đêm", "Ẩm thực địa phương"],
    coverImageUrl: coverSvg(
      "#FEF3C7",
      "#F59E0B",
      "ẢNH BÌA · CHỢ ĐÊM PHÚ QUỐC"
    ),
    content: [
      "Với ngân sách 300.000 đ một người, bạn hoàn toàn có thể thử đủ các món đặc sản nổi tiếng tại chợ đêm Dương Đông.",
      "Gợi ý thứ tự ăn: bánh tráng nướng 25.000 đ, bún quậy Kiến Xây 65.000 đ, nhum nướng mỡ hành 35.000 đ/con và kem cuộn dừa 40.000 đ.",
      "Nhớ hỏi giá niêm yết trước khi gọi hải sản tươi sống theo cân để tránh phát sinh ngoài dự kiến.",
    ].join("\n\n"),
    status: "pending",
    submittedAtIso: "2026-11-30T11:20:00+07:00",
    submittedDisplayLabel: "30/11 11:20",
    submittedFullLabel: "30/11/2026",
    internalNote: "",
    history: [
      {
        id: "bhist-02-1",
        at: "30/11/2026 11:20",
        actor: "bao.tran",
        action: "Gửi bài viết chờ duyệt",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "blg-03",
    title: "Kinh nghiệm leo Fansipan bằng đường bộ",
    authorUsername: "hieu_mtn",
    authorInitials: "HM",
    topic: "Trekking & Khám phá",
    tags: ["Sa Pa", "Fansipan", "Trekking"],
    coverImageUrl: coverSvg("#ECFDF5", "#34D399", "ẢNH BÌA · ĐỈNH FANSIPAN"),
    content: [
      "Tuyến Trạm Tôn là lựa chọn phổ biến nhất cho người mới leo Fansipan trong 2 ngày 1 đêm.",
      "Lưu ý kiểm tra thời tiết trước 3 ngày và chuẩn bị áo mưa gọn nhẹ. Đoạn mã mẫu từ cộng đồng <script>alert('xss')</script> sẽ luôn được hiển thị dưới dạng văn bản thuần an toàn.",
      "Điểm nghỉ 2.800m có lán gỗ và bữa tối nóng, nên mang thêm đèn pin đội đầu cho chặng đón bình minh.",
    ].join("\n\n"),
    status: "pending",
    submittedAtIso: "2026-11-29T20:48:00+07:00",
    submittedDisplayLabel: "29/11 20:48",
    submittedFullLabel: "29/11/2026",
    internalNote: "",
    history: [
      {
        id: "bhist-03-1",
        at: "29/11/2026 20:48",
        actor: "hieu_mtn",
        action: "Gửi bài viết chờ duyệt",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "blg-04",
    title: "Top 7 quán cà phê view hồ Tuyền Lâm",
    authorUsername: "linh.cafe",
    authorInitials: "LC",
    topic: "Cà phê & Check-in",
    tags: ["Đà Lạt", "Hồ Tuyền Lâm", "Cà phê"],
    coverImageUrl: coverSvg("#F3E8FF", "#A78BFA", "ẢNH BÌA · HỒ TUYỀN LÂM"),
    content: [
      "Khu vực quanh hồ Tuyền Lâm tập trung nhiều quán cà phê nằm giữa rừng thông yên tĩnh, thích hợp đi vào buổi sáng sớm từ 07:00 đến 09:30.",
      "Các quán nổi bật gồm The Wilder-nest, Lululola và Horizon Coffee. Đường đèo vào hồ có nhiều khúc cua gắt nên chạy chậm nếu đi xe máy.",
    ].join("\n\n"),
    status: "pending",
    submittedAtIso: "2026-11-29T09:12:00+07:00",
    submittedDisplayLabel: "29/11 09:12",
    submittedFullLabel: "29/11/2026",
    internalNote: "",
    history: [
      {
        id: "bhist-04-1",
        at: "29/11/2026 09:12",
        actor: "linh.cafe",
        action: "Gửi bài viết chờ duyệt",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "blg-05",
    title: "Review homestay Mộc Châu dịp cuối tuần",
    authorUsername: "namnguyen",
    authorInitials: "NN",
    topic: "Lưu trú",
    tags: ["Mộc Châu", "Homestay"],
    content: "",
    status: "pending",
    submittedAtIso: "2026-11-28T18:30:00+07:00",
    submittedDisplayLabel: "28/11 18:30",
    submittedFullLabel: "28/11/2026",
    internalNote: "",
    history: [
      {
        id: "bhist-05-1",
        at: "28/11/2026 18:30",
        actor: "namnguyen",
        action: "Gửi bài viết chờ duyệt",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "blg-06",
    title: "Lịch trình khám phá Huế 2 ngày 1 đêm",
    authorUsername: "thao.vy",
    authorInitials: "TV",
    topic: "Kinh nghiệm du lịch",
    tags: ["Huế", "Di sản"],
    coverImageUrl: coverSvg("#FCE7F3", "#F472B6", "ẢNH BÌA · ĐẠI NỘI HUẾ"),
    content: [
      "Ngày đầu tiên tham quan Đại Nội, chùa Thiên Mụ và thưởng thức bún bò Huế buổi sáng.",
      "Ngày thứ hai ghé lăng Khải Định, đồi Vọng Cảnh và chợ Đông Ba mua đặc sản mè xửng.",
    ].join("\n\n"),
    status: "pending",
    submittedAtIso: "2026-11-27T14:10:00+07:00",
    submittedDisplayLabel: "27/11 14:10",
    submittedFullLabel: "27/11/2026",
    internalNote: "",
    history: [
      {
        id: "bhist-06-1",
        at: "27/11/2026 14:10",
        actor: "thao.vy",
        action: "Gửi bài viết chờ duyệt",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "blg-07",
    title: "Cẩm nang đi bộ phố cổ Hội An buổi tối",
    authorUsername: "minhanh_trv",
    authorInitials: "MA",
    topic: "Kinh nghiệm du lịch",
    tags: ["Hội An", "Phố cổ"],
    coverImageUrl: coverSvg("#FFF7ED", "#FB923C", "ẢNH BÌA · PHỐ CỔ HỘI AN"),
    content: [
      "Khung giờ 17:30 – 20:00 là lúc đèn lồng lên đẹp nhất dọc sông Hoài. Nên gửi xe bên ngoài khu vực cấm xe cơ giới để đi bộ thoải mái.",
    ].join("\n\n"),
    status: "published",
    submittedAtIso: "2026-11-25T10:00:00+07:00",
    submittedDisplayLabel: "25/11 10:00",
    submittedFullLabel: "25/11/2026",
    publishedAtLabel: "25/11/2026 15:30",
    reviewerName: "Minh Anh",
    internalNote: "Bài viết rõ ràng, ảnh minh họa phù hợp.",
    history: [
      {
        id: "bhist-07-2",
        at: "25/11/2026 15:30",
        actor: "Minh Anh",
        action: "Duyệt đăng bài viết",
        statusAfter: "published",
      },
      {
        id: "bhist-07-1",
        at: "25/11/2026 10:00",
        actor: "minhanh_trv",
        action: "Gửi bài viết chờ duyệt",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "blg-08",
    title: "Bánh mì Sài Gòn: 5 tiệm lâu đời tại Quận 1",
    authorUsername: "quoc.bao",
    authorInitials: "QB",
    topic: "Ẩm thực",
    tags: ["TP. Hồ Chí Minh", "Bánh mì"],
    coverImageUrl: coverSvg("#FEF2F2", "#F87171", "ẢNH BÌA · ẨM THỰC SÀI GÒN"),
    content: [
      "Từ bánh mì Huỳnh Hoa đến bánh mì Hòa Mã, mỗi tiệm có hương vị pate và đồ chua riêng biệt phục vụ từ sáng sớm.",
    ].join("\n\n"),
    status: "published",
    submittedAtIso: "2026-11-22T08:15:00+07:00",
    submittedDisplayLabel: "22/11 08:15",
    submittedFullLabel: "22/11/2026",
    publishedAtLabel: "22/11/2026 11:00",
    reviewerName: "Minh Anh",
    internalNote: "",
    history: [
      {
        id: "bhist-08-2",
        at: "22/11/2026 11:00",
        actor: "Minh Anh",
        action: "Duyệt đăng bài viết",
        statusAfter: "published",
      },
      {
        id: "bhist-08-1",
        at: "22/11/2026 08:15",
        actor: "quoc.bao",
        action: "Gửi bài viết chờ duyệt",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "blg-09",
    title: "Hướng dẫn di chuyển sân bay Cam Ranh về Nha Trang",
    authorUsername: "khanh.linh",
    authorInitials: "KL",
    topic: "Kinh nghiệm du lịch",
    tags: ["Nha Trang", "Di chuyển"],
    content: [
      "Xe buýt Đất Mới số 18 chạy tuyến sân bay Cam Ranh – trung tâm Nha Trang với giá vé niêm yết 65.000 đ/lượt.",
    ].join("\n\n"),
    status: "published",
    submittedAtIso: "2026-11-18T13:45:00+07:00",
    submittedDisplayLabel: "18/11 13:45",
    submittedFullLabel: "18/11/2026",
    publishedAtLabel: "18/11/2026 16:20",
    reviewerName: "Minh Anh",
    internalNote: "",
    history: [
      {
        id: "bhist-09-2",
        at: "18/11/2026 16:20",
        actor: "Minh Anh",
        action: "Duyệt đăng bài viết",
        statusAfter: "published",
      },
      {
        id: "bhist-09-1",
        at: "18/11/2026 13:45",
        actor: "khanh.linh",
        action: "Gửi bài viết chờ duyệt",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "blg-10",
    title: "Quảng cáo tour giảm giá 70% không rõ nguồn",
    authorUsername: "promo_bot",
    authorInitials: "PB",
    topic: "Lưu trú",
    tags: ["Tour"],
    content: [
      "Liên hệ ngay số điện thoại cá nhân để đặt phòng giá sốc không cần cọc.",
    ].join("\n\n"),
    status: "hidden",
    submittedAtIso: "2026-11-24T21:00:00+07:00",
    submittedDisplayLabel: "24/11 21:00",
    submittedFullLabel: "24/11/2026",
    hideReason: "Nội dung mang tính quảng cáo/spam, không phải chia sẻ trải nghiệm du lịch.",
    internalNote: "Tài khoản có dấu hiệu gửi tin quảng cáo lặp lại.",
    history: [
      {
        id: "bhist-10-2",
        at: "24/11/2026 22:10",
        actor: "Minh Anh",
        action: "Ẩn / Từ chối bài viết",
        reason: "Nội dung mang tính quảng cáo/spam, không phải chia sẻ trải nghiệm du lịch.",
        internalNote: "Tài khoản có dấu hiệu gửi tin quảng cáo lặp lại.",
        statusAfter: "hidden",
      },
      {
        id: "bhist-10-1",
        at: "24/11/2026 21:00",
        actor: "promo_bot",
        action: "Gửi bài viết chờ duyệt",
        statusAfter: "pending",
      },
    ],
  },
  {
    id: "blg-11",
    title: "Review ngắn về bãi biển Mỹ Khê",
    authorUsername: "tuan_anh",
    authorInitials: "TA",
    topic: "Kinh nghiệm du lịch",
    tags: ["Đà Nẵng"],
    content: [
      "Bãi biển sạch, sóng êm vào buổi sáng, có khu vực tắm nước ngọt ngay gần công viên Biển Đông.",
    ].join("\n\n"),
    status: "hidden",
    submittedAtIso: "2026-10-20T09:00:00+07:00",
    submittedDisplayLabel: "20/10 09:00",
    submittedFullLabel: "20/10/2026",
    hideReason: "Thông tin còn sơ sài, tác giả đề nghị ẩn tạm để bổ sung thêm ảnh.",
    internalNote: "Có thể xét lại nếu tác giả gửi bản cập nhật.",
    history: [
      {
        id: "bhist-11-2",
        at: "20/10/2026 11:30",
        actor: "Minh Anh",
        action: "Ẩn / Từ chối bài viết",
        reason: "Thông tin còn sơ sài, tác giả đề nghị ẩn tạm để bổ sung thêm ảnh.",
        internalNote: "Có thể xét lại nếu tác giả gửi bản cập nhật.",
        statusAfter: "hidden",
      },
      {
        id: "bhist-11-1",
        at: "20/10/2026 09:00",
        actor: "tuan_anh",
        action: "Gửi bài viết chờ duyệt",
        statusAfter: "pending",
      },
    ],
  },
];
