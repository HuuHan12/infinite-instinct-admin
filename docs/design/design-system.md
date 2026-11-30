# Design System — Infinite Instinct Admin

Tham chiếu visual chính từ bản thiết kế Lovable kết hợp quy chuẩn token 3 lớp (`src/styles/tokens.css`).

## Bảng màu chuẩn (Light Mode Default)
- **Nền tổng thể (`--color-background`)**: `#F6F8FC`
- **Card / Sidebar (`--color-card`, `--sidebar-bg`)**: `#FFFFFF`
- **Primary (`--color-primary`)**: `#2563EB`
- **Border (`--color-border`)**: `#E2E8F0`
- **Hỗ trợ Dark Mode**: Chuyển đổi qua `ThemeContext` (class `.dark` trên `<html>`).

## Typography & Iconography
- **Font chính**: `Inter` (self-hosted WOFF2 qua `@fontsource/inter`, đầy đủ tập ký tự tiếng Việt với `font-display: swap`, weights 400/500/600/700).
- **Số liệu**: Dùng `Inter` kết hợp `tabular-nums`; `font-mono` chỉ dùng cho mã kỹ thuật (`requestId`, `code`).
- **Icons**: `@phosphor-icons/react` thống nhất trên toàn bộ ứng dụng.
