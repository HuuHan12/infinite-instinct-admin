# infinite-instinct-admin

Giao diện bảng điều khiển quản trị cho **Infinite Instinct** — nền tảng lập kế hoạch du lịch dựa trên trí tuệ nhân tạo.

> **Lưu ý hiện tại**: Dự án đang ở giai đoạn **Demo / Mock Data** (chưa kết nối backend `BE_Travel`, database, Google OAuth hay cổng thanh toán thật).

## 1. Cài đặt & Chạy dự án

Yêu cầu: Node.js >= 20, npm >= 10.

```bash
# Cài đặt dependencies
npm install

# Khởi chạy môi trường phát triển
npm run dev

# Kiểm tra TypeScript (app + node)
npm run typecheck

# Kiểm tra ESLint
npm run lint

# Chạy unit/integration tests (Vitest)
npm run test

# Build production
npm run build
```

## 2. Cấu trúc thư mục chính

```text
src/
├── assets/         # brand/ và explore/
├── component/      # ui/ (Radix + Tailwind), layout/ (AppShell), shared/, charts/
├── config/         # navigation.ts (nhóm menu /admin/* & breadcrumb)
├── contexts/       # AuthContext (Demo), ThemeContext (Light/Dark)
├── hooks/          # Custom React hooks
├── lib/            # Tiện ích tích hợp thư viện (cn.ts)
├── mocks/          # Dữ liệu mẫu nội bộ
├── routes/         # auth/, dashboard/, và các phân hệ /admin/*
├── services/       # Tầng truy cập dữ liệu (tách khỏi JSX)
├── styles/         # tokens.css (3 lớp token) và globals.css
├── types/          # Định nghĩa TypeScript interfaces
└── utils/          # Hàm định dạng thuần (tiền tệ, ngày giờ, độ trễ)
```

## 3. Danh mục Route (`/admin/*`)

- `/admin` — Tổng quan
- `/admin/places` — Địa điểm
- `/admin/places/reports` — Báo cáo thông tin sai
- `/admin/hotels` — Khách sạn
- `/admin/blogs` — Blog cộng đồng
- `/admin/ai/index` — Chỉ mục & Tìm thử
- `/admin/ai/eval` — Đánh giá chất lượng AI
- `/admin/ai/logs` — Nhật ký & Chuyến đi lỗi
- `/admin/users` — Người dùng & Phân quyền
- `/admin/billing` — Gói dịch vụ & Giao dịch
- `/admin/system` — Tích hợp & Trạng thái
- `/auth/login` — Đăng nhập quản trị (Demo)
