import { describe, expect, it } from "vitest";
import { ADMIN_NAV_GROUPS, getAdminBreadcrumbs } from "@/config/navigation";

describe("ADMIN_NAV_GROUPS & getAdminBreadcrumbs", () => {
  it("contains all 5 catalog navigation groups with /admin routes", () => {
    expect(ADMIN_NAV_GROUPS.map((g) => g.label)).toEqual([
      "Tổng quan",
      "Nội dung du lịch",
      "AI & Tìm kiếm",
      "Kinh doanh & Người dùng",
      "Hệ thống",
    ]);

    const paths = ADMIN_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.path));
    expect(paths).toEqual([
      "/admin",
      "/admin/places",
      "/admin/places/reports",
      "/admin/hotels",
      "/admin/blogs",
      "/admin/ai/index",
      "/admin/ai/eval",
      "/admin/ai/logs",
      "/admin/users",
      "/admin/billing",
      "/admin/system",
    ]);
  });

  it("builds breadcrumbs accurately for root and nested admin routes", () => {
    expect(getAdminBreadcrumbs("/admin")).toEqual([
      { label: "Quản trị", path: "/admin" },
      { label: "Tổng quan" },
    ]);

    expect(getAdminBreadcrumbs("/admin/places/reports")).toEqual([
      { label: "Quản trị", path: "/admin" },
      { label: "Nội dung du lịch" },
      { label: "Báo cáo thông tin sai" },
    ]);

    expect(getAdminBreadcrumbs("/admin/ai/logs")).toEqual([
      { label: "Quản trị", path: "/admin" },
      { label: "AI & Tìm kiếm" },
      { label: "Nhật ký & Chuyến đi lỗi" },
    ]);
  });
});
