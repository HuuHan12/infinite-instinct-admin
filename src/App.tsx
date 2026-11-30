import * as React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { AppShell } from "@/component/layout/AppShell";
import { UnderConstructionPage } from "@/component/shared/UnderConstructionPage";
import { Skeleton } from "@/component/ui/skeleton";
import { TooltipProvider } from "@/component/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";

const LoginPage = React.lazy(() => import("@/routes/auth/LoginPage"));
const DashboardPage = React.lazy(() => import("@/routes/dashboard/DashboardPage"));
const PlacesPage = React.lazy(() => import("@/routes/places/PlacesPage"));
const PlaceReportsPage = React.lazy(
  () => import("@/routes/places/reports/PlaceReportsPage")
);
const HotelsPage = React.lazy(() => import("@/routes/hotels/HotelsPage"));
const AIIndexPage = React.lazy(() => import("@/routes/ai/index/AIIndexPage"));

function PageFallback() {
  return (
    <div className="space-y-4 p-2">
      <Skeleton className="h-9 w-64 rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  );
}

/** Demo-only route guard; replace with real token verification when BE_Travel is integrated. */
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/auth/login" replace />;
  }
  return <>{children}</>;
}

export function AppRoutes() {
  return (
    <React.Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/" element={<Navigate to="/admin" replace />} />
        <Route path="/auth/login" element={<LoginPage />} />

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />

          {/* Nội dung du lịch */}
          <Route path="places" element={<PlacesPage />} />
          <Route path="places/reports" element={<PlaceReportsPage />} />
          <Route path="hotels" element={<HotelsPage />} />
          <Route
            path="blogs"
            element={
              <UnderConstructionPage
                title="Blog cộng đồng"
                group="Nội dung du lịch"
                routePath="/admin/blogs"
                description="Kiểm duyệt bài viết chia sẻ kinh nghiệm và cẩm nang du lịch."
              />
            }
          />

          {/* AI & Tìm kiếm */}
          <Route path="ai/index" element={<AIIndexPage />} />
          <Route
            path="ai/eval"
            element={
              <UnderConstructionPage
                title="Đánh giá chất lượng AI"
                group="AI & Tìm kiếm"
                routePath="/admin/ai/eval"
                description="Theo dõi điểm chất lượng lịch trình, độ chính xác và phản hồi."
              />
            }
          />
          <Route
            path="ai/logs"
            element={
              <UnderConstructionPage
                title="Nhật ký & Chuyến đi lỗi"
                group="AI & Tìm kiếm"
                routePath="/admin/ai/logs"
                description="Tra cứu log xử lý AI, lỗi sinh lịch trình và cơ chế fallback."
              />
            }
          />

          {/* Kinh doanh & Người dùng */}
          <Route
            path="users"
            element={
              <UnderConstructionPage
                title="Người dùng & Phân quyền"
                group="Kinh doanh & Người dùng"
                routePath="/admin/users"
                description="Quản lý tài khoản người dùng, vai trò và hạn mức sử dụng."
              />
            }
          />
          <Route
            path="billing"
            element={
              <UnderConstructionPage
                title="Gói dịch vụ & Giao dịch"
                group="Kinh doanh & Người dùng"
                routePath="/admin/billing"
                description="Quản lý các gói thuê bao, hóa đơn và lịch sử giao dịch."
              />
            }
          />

          {/* Hệ thống */}
          <Route
            path="system"
            element={
              <UnderConstructionPage
                title="Tích hợp & Trạng thái"
                group="Hệ thống"
                routePath="/admin/system"
                description="Theo dõi kết nối dịch vụ, trạng thái tích hợp và cấu hình hệ thống."
              />
            }
          />
        </Route>

        {/* Legacy route redirects for backward compatibility */}
        <Route path="/explore" element={<Navigate to="/admin/places" replace />} />
        <Route path="/users" element={<Navigate to="/admin/users" replace />} />
        <Route path="/subscriptions" element={<Navigate to="/admin/billing" replace />} />
        <Route path="/payments" element={<Navigate to="/admin/billing" replace />} />
        <Route path="/ai-monitoring" element={<Navigate to="/admin/ai/logs" replace />} />
        <Route path="/settings" element={<Navigate to="/admin/system" replace />} />

        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </React.Suspense>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <TooltipProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
          <Toaster richColors position="top-right" />
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
