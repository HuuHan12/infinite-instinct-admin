# Chuẩn Responsive — Infinite Instinct Admin

Tài liệu này quy định các nguyên tắc responsive dùng chung cho toàn bộ `Admin_Travel`, áp dụng từ `AppShell`, trang Tổng quan (`/admin`) và các trang nghiệp vụ tiếp theo ở Giai đoạn C.

## 1. Breakpoints chuẩn (Tailwind CSS)
- **Mobile (`< 768px`, dưới `md`)**:
  - Ẩn sidebar khỏi layout chính, mở qua nút menu (`h-11 w-11`) thành drawer trượt trái có backdrop.
  - Topbar ưu tiên nút menu, breadcrumb rút gọn và tài khoản; thanh tìm kiếm mở qua nút toggle (`md:hidden`).
  - Lưới KPI 1 cột (`grid-cols-1`), form nhiều cột chuyển thành 1 cột.
- **Tablet (`768px–1023px`, `md` tới `< lg`)**:
  - Sidebar tiếp tục dùng dạng drawer để nhường chiều ngang cho nội dung.
  - Lưới KPI 2 cột (`sm:grid-cols-2`), thanh tìm kiếm hiển thị trực tiếp trên topbar (`md:block`).
- **Desktop (`>= 1024px`, `lg+`)**:
  - Sidebar cố định bên trái (`lg:flex`, `w-[var(--sidebar-width)]`) và nội dung dịch phải `lg:pl-[var(--sidebar-width)]`.
  - Chỉ dùng lưới 4 cột (`xl:grid-cols-4`) khi nội dung đủ rộng (`>= 1280px`); ở `1024px` giữ KPI 2 cột để tránh ép số tiền hoặc tràn card.

## 2. Quy tắc chống tràn ngang & Flex/Grid
- **Bắt buộc `min-w-0`**: Mọi vùng chứa `flex` hoặc `grid` có bảng, biểu đồ hoặc chữ dài phải có `min-w-0` (`<main>`, wrapper nội dung, các cột `lg:col-span-*`, `Card`).
- **Không che lỗi bằng `overflow-x-hidden` toàn trang**: Không đặt `overflow-x: hidden` lên `html`/`body` để giấu phần tử tràn; phải xử lý tại đúng container con.
- **Không thu nhỏ desktop bằng `transform: scale` / `zoom`**.

## 3. Drawer, Modal, Bảng & Biểu đồ
- **Drawer (`AppShell`)**: Khóa cuộn `document.body.style.overflow = "hidden"` khi mở, đóng bằng nút `X`, click backdrop, phím `Escape` hoặc sau khi chọn mục menu; trả focus về nút mở menu khi đóng.
- **Modal (`DialogContent`)**: Giới hạn chiều rộng `w-[calc(100%-2rem)]` và chiều cao `max-h-[calc(100dvh-2rem)] overflow-y-auto` để cuộn được khi zoom 200% hoặc trên màn hình nhỏ mà vẫn bấm được nút đóng/lưu.
- **Bảng dữ liệu (`Table`)**: Luôn bọc trong vùng cuộn ngang riêng (`overflow-x-auto` bên trong `Card` có `overflow-hidden`). Tiền trong bảng căn phải (`text-right tabular-nums`), tên dài dùng `truncate` kèm `title` hoặc drawer chi tiết.
- **Biểu đồ (`Recharts`)**: Dùng `<ResponsiveContainer width="100%" height="100%" minWidth={0}>`, `XAxis` đặt `interval="preserveStartEnd"`, `Tooltip` đặt `allowEscapeViewBox={{ x: false, y: false }}` và `maxWidth: "calc(100vw - 2rem)"` để không vượt viewport khi chạm trên mobile.

## 4. Tương tác & Touch Targets
- Các nút bấm chính trên mobile/topbar đạt tối thiểu `40–44px` (`h-11 w-11` cho icon button trên mobile), có `:focus-visible` rõ ràng và không phụ thuộc hoàn toàn vào trạng thái hover.
- Toolbar/bộ lọc luôn dùng `flex-wrap` hoặc grid linh hoạt; pagination và bộ đếm kết quả cho phép xuống hàng tự nhiên.
