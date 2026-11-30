import { expect, it } from "vitest";
import { getRouteAccess, canAccessRoute, canManageRoute, ROUTE_PERMISSIONS } from "./permissions";
it("uses the same access levels for matrix, navigation and write controls", () => {
  expect(getRouteAccess("EDITOR", "/admin/places")).toBe("edit");
  expect(getRouteAccess("MODERATOR", "/admin/places")).toBe("view");
  expect(canManageRoute("MODERATOR", "/admin/places")).toBe(false);
  expect(canManageRoute("MODERATOR", "/admin/places/reports")).toBe(true);
  expect(canAccessRoute("MODERATOR", "/admin/hotels")).toBe(false);
  expect(canAccessRoute("MODERATOR", "/admin/ai/logs")).toBe(false);
  expect(getRouteAccess("EDITOR", "/admin/blogs")).toBe("view");
  expect(canManageRoute("EDITOR", "/admin/ai/index")).toBe(false);
  for (const path of Object.keys(ROUTE_PERMISSIONS)) {
    expect(canAccessRoute("USER", path)).toBe(false);
    expect(getRouteAccess("ADMIN", path)).toBe("full");
  }
});
