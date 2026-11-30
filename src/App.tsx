import * as React from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { AppShell } from "@/component/layout/AppShell";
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
const BlogsPage = React.lazy(() => import("@/routes/blogs/BlogsPage"));
const AIIndexPage = React.lazy(() => import("@/routes/ai/index/AIIndexPage"));
const SystemPage = React.lazy(() => import("@/routes/system/SystemPage"));
const BillingPage = React.lazy(() => import("@/routes/billing/BillingPage"));
const UsersPage = React.lazy(() => import("@/routes/users/UsersPage"));
const AILogsPage = React.lazy(() => import("@/routes/ai/logs/AILogsPage"));
const AIEvalPage = React.lazy(() => import("@/routes/ai/eval/AIEvalPage"));

function BillingRoute() { const location = useLocation(); return <BillingPage key={location.search} />; }

function AILogsRoute() {
  const location = useLocation();
  return <AILogsPage key={location.search} />;
}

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
  const { authStatus } = useAuth();
  const location = useLocation();

  if (authStatus === "loading") {
    return (
      <div className="min-h-dvh bg-background p-6" aria-busy="true" aria-label="Đang kiểm tra phiên đăng nhập">
        <PageFallback />
      </div>
    );
  }

  if (authStatus === "unauthenticated") {
    const candidate = `${location.pathname}${location.search}`;
    const isSafeReturn =
      candidate.startsWith("/admin") && !candidate.startsWith("//");
    const loginPath = isSafeReturn
      ? `/auth/login?redirect=${encodeURIComponent(candidate)}`
      : "/auth/login";
    return <Navigate to={loginPath} replace />;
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
          <Route path="blogs" element={<BlogsPage />} />

          {/* AI & Tìm kiếm */}
          <Route path="ai/index" element={<AIIndexPage />} />
          <Route path="ai/eval" element={<AIEvalPage />} />
          <Route path="ai/logs" element={<AILogsRoute />} />

          {/* Kinh doanh & Người dùng */}
          <Route path="users" element={<UsersPage />} />
          <Route path="billing" element={<BillingRoute />} />

          {/* Hệ thống */}
          <Route path="system" element={<SystemPage />} />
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
