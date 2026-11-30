import type { AdminRole } from "@/types";
import type { ManagedRole } from "@/types/users";

export type AccessLevel = "full" | "edit" | "view" | "none";
export const ACCESS_LABELS: Record<AccessLevel, string> = { full: "Toàn quyền", edit: "Xem & sửa", view: "Chỉ xem", none: "Không truy cập" };
export interface RoutePermissionPolicy {
  path: string;
  title: string;
  group: string;
  access: Record<ManagedRole, AccessLevel>;
  allowedRoles: ManagedRole[];
}
const definitions: Array<[string, string, string, AccessLevel, AccessLevel]> = [
  ["/admin", "Tổng quan", "Tổng quan", "view", "view"],
  ["/admin/places", "Địa điểm", "Nội dung du lịch", "edit", "view"],
  ["/admin/places/reports", "Báo cáo thông tin sai", "Nội dung du lịch", "edit", "edit"],
  ["/admin/hotels", "Khách sạn", "Nội dung du lịch", "edit", "none"],
  ["/admin/blogs", "Blog cộng đồng", "Nội dung du lịch", "view", "edit"],
  ["/admin/ai/index", "Chỉ mục & Tìm thử", "AI & Tìm kiếm", "view", "none"],
  ["/admin/ai/eval", "Đánh giá chất lượng AI", "AI & Tìm kiếm", "view", "none"],
  ["/admin/ai/logs", "Sự cố & Chuyến đi", "AI & Tìm kiếm", "view", "none"],
  ["/admin/users", "Người dùng & Phân quyền", "Kinh doanh & Hệ thống", "none", "none"],
  ["/admin/billing", "Gói dịch vụ & Giao dịch", "Kinh doanh & Hệ thống", "none", "none"],
  ["/admin/system", "Tích hợp & Trạng thái", "Kinh doanh & Hệ thống", "none", "none"],
];
/** UI policy only. Backend authorization must be enforced independently. */
export const ROUTE_PERMISSIONS: Record<string, RoutePermissionPolicy> = Object.fromEntries(definitions.map(([path, title, group, editor, moderator]) => {
  const access: Record<ManagedRole, AccessLevel> = { ADMIN: "full", EDITOR: editor, MODERATOR: moderator, USER: "none" };
  return [path, { path, title, group, access, allowedRoles: (Object.keys(access) as ManagedRole[]).filter((role) => access[role] !== "none") }];
}));

export function getRouteAccess(role: ManagedRole, pathname: string): AccessLevel {
  return ROUTE_PERMISSIONS[normalizeAdminPath(pathname)]?.access[role] ?? "none";
}
export function canManageRoute(role: ManagedRole, pathname: string): boolean {
  return ["full", "edit"].includes(getRouteAccess(role, pathname));
}

export interface ResolvedRoutePolicy {
  defined: boolean;
  path: string;
  title: string;
  allowedRoles: ManagedRole[];
}

export function normalizeAdminPath(pathname: string): string {
  const cleaned = pathname.split("?")[0].split("#")[0].replace(/\/+$/, "");
  return cleaned || "/admin";
}

export function getRoutePolicy(pathname: string): ResolvedRoutePolicy {
  const normalized = normalizeAdminPath(pathname);
  const direct = ROUTE_PERMISSIONS[normalized];
  if (direct) {
    return {
      defined: true,
      path: direct.path,
      title: direct.title,
      allowedRoles: [...direct.allowedRoles],
    };
  }

  return {
    defined: false,
    path: normalized,
    title: normalized,
    allowedRoles: [],
  };
}

export function canAccessRoute(role: ManagedRole, pathname: string): boolean {
  const policy = getRoutePolicy(pathname);
  if (!policy.defined) return false;
  return policy.allowedRoles.includes(role);
}

export function getFallbackRouteForRole(role: AdminRole): {
  path: string;
  label: string;
} {
  if (canAccessRoute(role, "/admin")) {
    return { path: "/admin", label: "Về trang Tổng quan" };
  }
  const firstAllowed = Object.values(ROUTE_PERMISSIONS).find((p) =>
    p.allowedRoles.includes(role)
  );
  if (firstAllowed) {
    return {
      path: firstAllowed.path,
      label: `Về trang ${firstAllowed.title}`,
    };
  }
  return { path: "/auth/login", label: "Về trang đăng nhập" };
}
