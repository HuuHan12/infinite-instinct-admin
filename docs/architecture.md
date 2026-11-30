# Kiến trúc Frontend — Infinite Instinct Admin

## Nguyên tắc tổ chức
- **Phân tách tầng rõ ràng**:
  - `src/component/`: Chỉ chứa UI primitives (`ui/`), khung điều hướng (`layout/`), thành phần dùng chung nhiều trang (`shared/`) và biểu đồ (`charts/`). Không tạo thư mục `components/` song song.
  - `src/routes/`: Chứa trang và component đặc thù của từng trang đặt cạnh nhau.
  - `src/services/` & `src/mocks/`: Mọi dữ liệu hiển thị đều đi qua tầng service; không nhúng mock data trực tiếp trong JSX.
- **Demo Boundary**:
  - `AuthContext` và `ProtectedRoute` hiện phục vụ luồng demo, có nhãn nhận diện rõ ràng trên giao diện (`Demo Mode`).
  - Không lưu secret vào biến `VITE_*`.
