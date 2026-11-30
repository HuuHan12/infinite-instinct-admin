import * as React from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  List,
  MagnifyingGlass,
  Moon,
  SignOut,
  Sun,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { BrandLogo } from "@/component/layout/BrandLogo";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/component/ui/dropdown-menu";
import { Input } from "@/component/ui/input";
import { ADMIN_NAV_GROUPS, getAdminBreadcrumbs } from "@/config/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";
import { placeReportsService } from "@/services/placeReportsService";

const DEMO_NOTIFICATIONS = [
  {
    id: "notif-1",
    title: "7 báo cáo thông tin sai chờ xử lý",
    detail: "2 báo cáo đã quá hạn 48 giờ",
    path: "/admin/places/reports?priority=high&status=pending",
    tone: "destructive" as const,
  },
  {
    id: "notif-2",
    title: "3 chuyến đi AI thất bại",
    detail: "Cần kiểm tra log mô hình & fallback",
    path: "/admin/ai/logs?status=failed",
    tone: "warning" as const,
  },
  {
    id: "notif-3",
    title: "14 địa điểm quá 90 ngày chưa kiểm tra",
    detail: "Danh sách cần rà soát định kỳ",
    path: "/admin/places?filter=stale-90d",
    tone: "default" as const,
  },
];

export function AppShell() {
  const [mobileOpenPath, setMobileOpenPath] = React.useState<string | null>(null);
  const [mobileSearchOpen, setMobileSearchOpen] = React.useState(false);
  const [quickSearch, setQuickSearch] = React.useState("");
  const [searchFocused, setSearchFocused] = React.useState(false);
  const [pendingReportsCount, setPendingReportsCount] = React.useState(
    () => placeReportsService.getReportCounts().pending
  );

  React.useEffect(() => {
    const syncCounts = () => {
      setPendingReportsCount(placeReportsService.getReportCounts().pending);
    };
    const unsubscribe = placeReportsService.subscribe(syncCounts);
    return unsubscribe;
  }, []);

  const searchContainerRef = React.useRef<HTMLDivElement>(null);
  const menuTriggerRef = React.useRef<HTMLButtonElement>(null);
  const drawerCloseRef = React.useRef<HTMLButtonElement>(null);
  const mobileSearchInputRef = React.useRef<HTMLInputElement>(null);

  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const mobileOpen = mobileOpenPath === location.pathname;

  const breadcrumbs = React.useMemo(
    () => getAdminBreadcrumbs(location.pathname),
    [location.pathname]
  );

  const allNavItems = React.useMemo(
    () =>
      ADMIN_NAV_GROUPS.flatMap((g) =>
        g.items.map((item) => ({ ...item, groupLabel: g.label }))
      ),
    []
  );

  const searchSuggestions = React.useMemo(() => {
    const q = quickSearch.trim().toLowerCase();
    if (!q) return allNavItems.slice(0, 5);
    return allNavItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.groupLabel.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q)
    );
  }, [allNavItems, quickSearch]);

  const closeDrawer = React.useCallback((restoreFocus = true) => {
    setMobileOpenPath(null);
    if (restoreFocus) {
      window.requestAnimationFrame(() => {
        menuTriggerRef.current?.focus();
      });
    }
  }, []);

  // Lock background scroll & handle Escape key + focus when mobile drawer is open
  React.useEffect(() => {
    if (!mobileOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerCloseRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeDrawer(true);
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen, closeDrawer]);

  // Focus mobile search input when toggled open
  React.useEffect(() => {
    if (mobileSearchOpen) {
      mobileSearchInputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  // Close search suggestion popover when clicking outside
  React.useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchSuggestions.length > 0) {
      navigate(searchSuggestions[0].path);
      setSearchFocused(false);
      setMobileSearchOpen(false);
    }
  };

  const handleDrawerLinkSelect = () => {
    setMobileOpenPath(null);
  };

  const renderNavGroups = (onItemSelect?: () => void) => (
    <nav aria-label="Điều hướng quản trị" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {ADMIN_NAV_GROUPS.map((group) => (
        <div key={group.id} className="space-y-1">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {group.label}
          </p>
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const IconComponent = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/admin" || item.path === "/admin/places"}
                  title={item.title}
                  onClick={onItemSelect}
                  className={({ isActive }) =>
                    cn(
                      "flex min-h-[40px] items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
                      isActive
                        ? "bg-accent font-semibold text-accent-foreground"
                        : "font-normal text-muted-foreground hover:bg-muted hover:text-foreground"
                    )
                  }
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <IconComponent size={18} weight="regular" aria-hidden="true" />
                    <span className="truncate">{item.title}</span>
                  </span>
                  {(() => {
                    const dynamicBadge =
                      item.path === "/admin/places/reports"
                        ? pendingReportsCount > 0
                          ? String(pendingReportsCount)
                          : undefined
                        : item.badge;
                    return dynamicBadge ? (
                      <Badge
                        variant="destructive"
                        className="h-5 min-w-5 shrink-0 justify-center px-1.5 py-0 text-[11px] font-semibold tabular-nums"
                      >
                        {dynamicBadge}
                      </Badge>
                    ) : null;
                  })()}
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Chuyển tới nội dung chính
      </a>

      {/* Desktop Sidebar (>= 1024px) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[var(--sidebar-width)] flex-col border-r border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] lg:flex">
        <div className="flex h-[var(--topbar-height)] items-center border-b border-[var(--sidebar-border)] px-5">
          <Link to="/admin" className="rounded-lg">
            <BrandLogo />
          </Link>
        </div>
        {renderNavGroups()}
      </aside>

      {/* Mobile & Tablet Drawer (< 1024px) */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu điều hướng quản trị"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => closeDrawer(true)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-[min(18rem,calc(100vw-2.5rem))] flex-col border-r border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] shadow-xl">
            <div className="flex h-[var(--topbar-height)] items-center justify-between border-b border-[var(--sidebar-border)] px-4">
              <Link to="/admin" onClick={() => closeDrawer(false)} className="rounded-lg">
                <BrandLogo />
              </Link>
              <Button
                ref={drawerCloseRef}
                type="button"
                variant="ghost"
                size="icon"
                className="h-11 w-11"
                aria-label="Đóng menu"
                onClick={() => closeDrawer(true)}
              >
                <X size={20} aria-hidden="true" />
              </Button>
            </div>
            {renderNavGroups(handleDrawerLinkSelect)}
          </aside>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-h-dvh min-w-0 flex-col lg:pl-[var(--sidebar-width)]">
        <header className="sticky top-0 z-20 border-b border-border bg-[var(--topbar-bg)] backdrop-blur-md">
          <div className="flex h-[var(--topbar-height)] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <Button
                ref={menuTriggerRef}
                type="button"
                variant="ghost"
                size="icon"
                className="h-11 w-11 shrink-0 lg:hidden"
                aria-label="Mở menu điều hướng"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpenPath(location.pathname)}
              >
                <List size={21} aria-hidden="true" />
              </Button>

              <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
                {breadcrumbs.map((seg, index) => {
                  const isLast = index === breadcrumbs.length - 1;
                  return (
                    <React.Fragment key={`${seg.label}-${index}`}>
                      {index > 0 ? (
                        <span className="shrink-0 text-muted-foreground" aria-hidden="true">
                          /
                        </span>
                      ) : null}
                      {seg.path && !isLast ? (
                        <Link
                          to={seg.path}
                          className="hidden truncate text-muted-foreground transition-colors hover:text-foreground sm:inline"
                        >
                          {seg.label}
                        </Link>
                      ) : (
                        <span
                          className={cn(
                            "truncate",
                            isLast ? "font-semibold text-foreground" : "text-muted-foreground"
                          )}
                        >
                          {seg.label}
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              {/* Desktop/Tablet Search (>= 768px) */}
              <div ref={searchContainerRef} className="relative hidden md:block md:w-60 lg:w-72">
                <form onSubmit={handleQuickSearchSubmit}>
                  <MagnifyingGlass
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={quickSearch}
                    onFocus={() => setSearchFocused(true)}
                    onChange={(e) => {
                      setQuickSearch(e.target.value);
                      setSearchFocused(true);
                    }}
                    placeholder="Tìm địa điểm, người dùng..."
                    aria-label="Tìm nhanh trong bảng điều khiển"
                    className="h-9 bg-background/80 pl-9 text-sm"
                  />
                </form>

                {searchFocused ? (
                  <div
                    role="region"
                    aria-label="Gợi ý tìm kiếm demo"
                    className="absolute right-0 top-11 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-lg"
                  >
                    <div className="flex items-center justify-between px-2 py-1 text-xs text-muted-foreground">
                      <span>Đi tới nhanh phân hệ</span>
                      <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                        Demo
                      </Badge>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      {searchSuggestions.length === 0 ? (
                        <p className="px-2 py-3 text-xs text-muted-foreground">
                          Tìm kiếm dữ liệu thật chưa hỗ trợ (chưa kết nối BE).
                        </p>
                      ) : (
                        searchSuggestions.map((item) => {
                          const Icon = item.icon;
                          return (
                            <button
                              key={item.path}
                              type="button"
                              onClick={() => {
                                navigate(item.path);
                                setSearchFocused(false);
                              }}
                              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted"
                            >
                              <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
                                <Icon size={15} aria-hidden="true" />
                                <span className="truncate">{item.title}</span>
                              </span>
                              <span className="shrink-0 text-[11px] text-muted-foreground">
                                {item.groupLabel}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Mobile Search Toggle (< 768px) */}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-11 w-11 md:hidden"
                aria-label={mobileSearchOpen ? "Đóng tìm kiếm" : "Mở tìm kiếm"}
                aria-expanded={mobileSearchOpen}
                onClick={() => setMobileSearchOpen((prev) => !prev)}
              >
                <MagnifyingGlass size={19} aria-hidden="true" />
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-11 w-11 sm:h-10 sm:w-10"
                onClick={toggleTheme}
                aria-label={
                  theme === "light" ? "Chuyển sang giao diện tối" : "Chuyển sang giao diện sáng"
                }
                title={theme === "light" ? "Chế độ tối" : "Chế độ sáng"}
              >
                {theme === "light" ? (
                  <Moon size={19} aria-hidden="true" />
                ) : (
                  <Sun size={19} aria-hidden="true" />
                )}
              </Button>

              {/* Bell Notifications Popover */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Thông báo hệ thống (Demo)"
                    className="relative h-11 w-11 sm:h-10 sm:w-10"
                  >
                    <Bell size={19} aria-hidden="true" />
                    <span
                      className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-destructive"
                      aria-hidden="true"
                    />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[min(20rem,calc(100vw-1.5rem))]">
                  <DropdownMenuLabel className="flex items-center justify-between">
                    <span>Thông báo cần xử lý</span>
                    <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                      Demo
                    </Badge>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {DEMO_NOTIFICATIONS.map((notif) => (
                    <DropdownMenuItem
                      key={notif.id}
                      onSelect={() => navigate(notif.path)}
                      className="flex-col items-start gap-0.5 py-2.5"
                    >
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        <WarningCircle
                          size={14}
                          className={
                            notif.tone === "destructive"
                              ? "text-destructive"
                              : notif.tone === "warning"
                              ? "text-warning"
                              : "text-primary"
                          }
                          aria-hidden="true"
                        />
                        {notif.title}
                      </span>
                      <span className="pl-5 text-[11px] text-muted-foreground">
                        {notif.detail}
                      </span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Admin Profile */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 gap-2 rounded-full px-2 hover:bg-muted sm:h-10"
                    aria-label={`Tài khoản ${user?.name ?? "Minh Anh"}`}
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                      {user?.avatarInitials ?? "MA"}
                    </span>
                    <span className="hidden text-sm font-medium sm:inline">
                      {user?.name ?? "Minh Anh"}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-foreground">{user?.name}</p>
                      <p className="text-xs font-normal text-muted-foreground">{user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => navigate("/admin/system")}>
                    Tích hợp &amp; Trạng thái
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => {
                      logout();
                      navigate("/auth/login");
                    }}
                    className="text-destructive focus:text-destructive"
                  >
                    <SignOut size={16} aria-hidden="true" />
                    <span>Đăng xuất (Demo)</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Mobile Expandable Search Panel (< 768px) */}
          {mobileSearchOpen ? (
            <div className="border-t border-border bg-card px-3 py-2.5 md:hidden">
              <form onSubmit={handleQuickSearchSubmit} className="relative">
                <MagnifyingGlass
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  ref={mobileSearchInputRef}
                  type="search"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Tìm địa điểm, người dùng..."
                  aria-label="Tìm nhanh trên thiết bị di động"
                  className="h-10 pl-9 text-sm"
                />
              </form>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {searchSuggestions.slice(0, 4).map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => {
                      navigate(item.path);
                      setMobileSearchOpen(false);
                    }}
                    className="min-h-8 cursor-pointer rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    {item.title}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </header>

        <main id="main-content" className="min-w-0 flex-1 p-3 sm:p-5 lg:p-6">
          <div className="mx-auto w-full min-w-0 max-w-[1440px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
