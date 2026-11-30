import { beforeEach, expect, it } from "vitest";
import { usersService, filterManagedUsers, exportUsersCsv } from "./usersService";
import { canAccessRoute } from "@/config/permissions";
const actor = { id: "adm-01", name: "Minh Anh" };
beforeEach(() => usersService.resetMockStore());
it("changes role with audit while preserving the subscription and verification", async () => {
  const before = usersService.getSnapshot().users.find((u) => u.id === "usr-lananh")!;
  const snapshot = await usersService.changeRole({ id: before.id, version: before.version, role: "MODERATOR", reason: "Hỗ trợ kiểm duyệt mùa cao điểm", notify: true, actor });
  const after = snapshot.users.find((u) => u.id === before.id)!;
  expect(after).toEqual({ ...before, role: "MODERATOR", version: 2 });
  expect(snapshot.audit[0]).toMatchObject({ actorId: actor.id, userId: before.id, before: "USER", after: "MODERATOR", notification: "SIMULATED" });
  expect(canAccessRoute(after.role, "/admin/blogs")).toBe(true);
  expect(canAccessRoute(after.role, "/admin/users")).toBe(false);
  expect(canAccessRoute("EDITOR", "/admin/blogs")).toBe(true);
  expect(canAccessRoute("EDITOR", "/admin/system")).toBe(false);
});
it("rejects unauthorized, self, duplicate and stale mutations without duplicate audits", async () => {
  const params = { id: "usr-lananh", version: 1, role: "MODERATOR" as const, reason: "Hỗ trợ kiểm duyệt", notify: false, actor };
  await expect(usersService.changeRole({ ...params, actor: { id: "mod-01", name: "Mod" } })).rejects.toThrow("Chỉ quản trị viên");
  await expect(usersService.changeRole({ ...params, id: actor.id, role: "USER" })).rejects.toThrow("đang dùng");
  const first = usersService.changeRole(params);
  await expect(usersService.changeRole(params)).rejects.toThrow("đang được cập nhật");
  await first;
  await expect(usersService.changeRole(params)).rejects.toThrow("đã thay đổi");
  expect(usersService.getSnapshot().audit.filter((entry) => entry.userId === "usr-lananh")).toHaveLength(1);
});
it("locks and restores an unverified account without verifying it or changing its plan", async () => {
  const params = { id: "usr-maiphuong", version: 1, reason: "Tài khoản cần rà soát", actor };
  await usersService.changeStatus(params);
  const snapshot = await usersService.changeStatus({ ...params, version: 2 });
  const user = snapshot.users.find((u) => u.id === params.id)!;
  expect(user.status).toBe("ACTIVE");
  expect(user.emailVerified).toBe(false);
  expect(user.plan).toBe("FREE");
  await expect(usersService.changeRole({ ...params, version: 3, role: "MODERATOR", notify: true })).rejects.toThrow("email đã xác minh");
});
it("creates a pending invitation once, never an account, and distinguishes real email from username", async () => {
  const initial = usersService.getSnapshot();
  const params = { email: "new.staff@example.test", role: "EDITOR" as const, reason: "Bổ sung nhân sự nội dung", actor };
  const snapshot = await usersService.invite(params);
  expect(snapshot.users).toHaveLength(initial.users.length);
  expect(snapshot.invitations[0]).toMatchObject({ email: params.email, status: "PENDING", role: "EDITOR" });
  await expect(usersService.invite(params)).rejects.toThrow("lời mời chờ");
  const missing = initial.users.find((u) => u.email === null)!;
  const found = filterManagedUsers(initial.users, { search: missing.username, role: "", login: "", plan: "", status: "" });
  expect(found).toHaveLength(1);
  expect(found[0].email).toBeNull();
  expect(exportUsersCsv(found)).toContain('""');
});
