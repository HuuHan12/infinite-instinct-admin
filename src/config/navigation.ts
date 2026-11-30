import type { Icon } from "@phosphor-icons/react";
import {
  Article,
  Bed,
  ChartLineUp,
  CreditCard,
  Database,
  Flag,
  House,
  MapPin,
  PlugsConnected,
  Users,
  WarningOctagon,
} from "@phosphor-icons/react";

export interface NavItem {
  title: string;
  path: string;
  icon: Icon;
  badge?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    id: "overview",
    label: "Tổng quan",
    items: [{ title: "Tổng quan", path: "/admin", icon: House }],
  },
  {
    id: "content",
    label: "Nội dung du lịch",
    items: [
      { title: "Địa điểm", path: "/admin/places", icon: MapPin },
      { title: "Báo cáo thông tin sai", path: "/admin/places/reports", icon: Flag, badge: "7" },
      { title: "Khách sạn", path: "/admin/hotels", icon: Bed },
      { title: "Blog cộng đồng", path: "/admin/blogs", icon: Article },
    ],
  },
  {
    id: "ai",
    label: "AI & Tìm kiếm",
    items: [
      { title: "Chỉ mục & Tìm thử", path: "/admin/ai/index", icon: Database },
      { title: "Đánh giá chất lượng AI", path: "/admin/ai/eval", icon: ChartLineUp },
      { title: "Nhật ký & Chuyến đi lỗi", path: "/admin/ai/logs", icon: WarningOctagon },
    ],
  },
  {
    id: "business",
    label: "Kinh doanh & Người dùng",
    items: [
      { title: "Người dùng & Phân quyền", path: "/admin/users", icon: Users },
      { title: "Gói dịch vụ & Giao dịch", path: "/admin/billing", icon: CreditCard },
    ],
  },
  {
    id: "system",
    label: "Hệ thống",
    items: [{ title: "Tích hợp & Trạng thái", path: "/admin/system", icon: PlugsConnected }],
  },
];

export interface BreadcrumbSegment {
  label: string;
  path?: string;
}

export function getAdminBreadcrumbs(pathname: string): BreadcrumbSegment[] {
  const normalized = pathname.replace(/\/+$/, "") || "/admin";

  for (const group of ADMIN_NAV_GROUPS) {
    for (const item of group.items) {
      if (item.path === normalized) {
        if (item.path === "/admin") {
          return [{ label: "Quản trị", path: "/admin" }, { label: "Tổng quan" }];
        }
        return [
          { label: "Quản trị", path: "/admin" },
          { label: group.label },
          { label: item.title },
        ];
      }
    }
  }

  return [{ label: "Quản trị", path: "/admin" }, { label: "Tổng quan" }];
}
