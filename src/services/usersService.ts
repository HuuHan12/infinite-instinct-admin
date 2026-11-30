import { z } from "zod";
import { INITIAL_MANAGED_USERS, INITIAL_USER_AUDIT, USERS_SNAPSHOT_AT } from "@/mocks/users";
import { accountStatus } from "@/config/userLabels";
import type { ManagedRole, ManagedUser, UserActor, UserAuditEntry, UsersFilters, UsersScenario, UsersSnapshot } from "@/types/users";

let store: UsersSnapshot = { users: INITIAL_MANAGED_USERS.map((user) => ({ ...user })), audit: INITIAL_USER_AUDIT.map((entry) => ({ ...entry })), invitations: [] };
const busy = new Set<string>();
let seq = 0;
const delay = () => new Promise((resolve) => setTimeout(resolve, 160));
function clone(): UsersSnapshot { return { users: store.users.map((u) => ({ ...u })), audit: store.audit.map((a) => ({ ...a })), invitations: store.invitations.map((i) => ({ ...i })) }; }
function requireActor(actor: UserActor) {
  const current = store.users.find((user) => user.id === actor.id);
  if (!current || current.role !== "ADMIN" || current.status !== "ACTIVE") throw new Error("Chỉ quản trị viên đang hoạt động được thực hiện thao tác demo này.");
}
function requireReason(reason: string) { if (reason.trim().length < 5 || reason.trim().length > 500) throw new Error("Lý do cần từ 5 đến 500 ký tự."); }
function target(id: string, version: number, actor: UserActor) {
  requireActor(actor);
  const user = store.users.find((u) => u.id === id);
  if (!user) throw new Error("Không tìm thấy tài khoản.");
  if (user.version !== version) throw new Error("Tài khoản đã thay đổi. Đóng hồ sơ, bấm Làm mới rồi thử lại.");
  if (user.id === actor.id) throw new Error("Không đổi vai trò hoặc khóa tài khoản đang dùng trong demo.");
  return user;
}
function protectLastAdmin(user: ManagedUser) {
  if (user.role === "ADMIN" && user.status === "ACTIVE" && store.users.filter((u) => u.role === "ADMIN" && u.status === "ACTIVE").length <= 1) throw new Error("Phải giữ ít nhất một quản trị viên đang hoạt động.");
}
function audit(userId: string, actor: UserActor, action: UserAuditEntry["action"], reason: string, before: string, after: string, notify: boolean) {
  store.audit.unshift({ id: `audit-${++seq}`, userId, actorId: actor.id, actorName: actor.name, at: new Date().toISOString(), action, reason: reason.trim(), before, after, notification: notify ? "SIMULATED" : "NONE" });
}
async function exclusive<T>(id: string, run: () => T): Promise<T> {
  if (busy.has(id)) throw new Error("Tài khoản đang được cập nhật. Vui lòng chờ.");
  busy.add(id);
  try { await delay(); return run(); } finally { busy.delete(id); }
}
export function filterManagedUsers(users: ManagedUser[], filters: UsersFilters) {
  const query = filters.search.trim().toLowerCase();
  return users.filter((u) => (!query || u.username.toLowerCase().includes(query) || (u.email ?? "").toLowerCase().includes(query)) &&
    (!filters.role || u.role === filters.role) && (!filters.login || u.loginMethod === filters.login) &&
    (!filters.plan || (filters.plan === "INTERNAL" ? u.internal : !u.internal && u.plan === filters.plan)) &&
    (!filters.status || accountStatus(u) === filters.status));
}
function csvCell(value: string) { const safe = /^\s*[=+@-]/.test(value) ? "'" + value : value; return `"${safe.replaceAll('"', '""')}"`; }
export function exportUsersCsv(users: ManagedUser[]) {
  return "\uFEFF" + [["ID", "Username", "Email", "Email verified", "Login", "Role", "Plan", "Status", "Last active (ISO)"], ...users.map((u) => [u.id, u.username, u.email ?? "", String(u.emailVerified), u.loginMethod, u.role, u.internal ? "INTERNAL" : u.plan, accountStatus(u), u.lastActiveAt])].map((row) => row.map(csvCell).join(",")).join("\r\n");
}
export const usersService = {
  snapshotAt: USERS_SNAPSHOT_AT,
  getSnapshot: clone,
  async list(scenario: UsersScenario = "normal") {
    await delay();
    if (scenario === "error") throw new Error("Không thể tải danh sách (lỗi mô phỏng).");
    return scenario === "empty" ? { users: [], audit: [], invitations: [] } : clone();
  },
  async changeRole(params: { id: string; version: number; role: ManagedRole; reason: string; notify: boolean; actor: UserActor }) {
    return exclusive(params.id, () => {
      const user = target(params.id, params.version, params.actor);
      requireReason(params.reason);
      if (!["ADMIN", "EDITOR", "MODERATOR", "USER"].includes(params.role)) throw new Error("Vai trò không hợp lệ.");
      if (user.role === params.role) throw new Error("Vai trò mới phải khác vai trò hiện tại.");
      protectLastAdmin(user);
      if (params.notify && (!user.emailVerified || !user.email)) throw new Error("Chỉ mô phỏng thông báo khi có email đã xác minh.");
      const before = user.role;
      user.role = params.role;
      user.version += 1;
      audit(user.id, params.actor, "ROLE_CHANGED", params.reason, before, user.role, params.notify);
      return clone();
    });
  },
  async changeStatus(params: { id: string; version: number; reason: string; actor: UserActor }) {
    return exclusive(params.id, () => {
      const user = target(params.id, params.version, params.actor);
      requireReason(params.reason);
      if (user.status === "ACTIVE") protectLastAdmin(user);
      const before = user.status;
      user.status = user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
      user.version += 1;
      audit(user.id, params.actor, user.status === "ACTIVE" ? "RESTORED" : "SUSPENDED", params.reason, before, user.status, false);
      return clone();
    });
  },
  async invite(params: { email: string; role: Exclude<ManagedRole, "USER">; reason: string; actor: UserActor }) {
    return exclusive("invite", () => {
      requireActor(params.actor);
      requireReason(params.reason);
      const parsed = z.string().email().safeParse(params.email.trim().toLowerCase());
      if (!parsed.success) throw new Error("Email không hợp lệ.");
      const email = parsed.data;
      if (!["ADMIN", "EDITOR", "MODERATOR"].includes(params.role)) throw new Error("Chỉ mời vai trò nội bộ.");
      if (store.users.some((u) => u.email?.toLowerCase() === email) || store.invitations.some((i) => i.email === email)) throw new Error("Email đã có tài khoản hoặc lời mời chờ xử lý.");
      const id = `invite-${++seq}`;
      store.invitations.push({ id, email, role: params.role, status: "PENDING", createdAt: new Date().toISOString() });
      audit(id, params.actor, "INVITED", params.reason, "NONE", params.role, true);
      return clone();
    });
  },
  resetMockStore() { store = { users: INITIAL_MANAGED_USERS.map((u) => ({ ...u })), audit: INITIAL_USER_AUDIT.map((entry) => ({ ...entry })), invitations: [] }; busy.clear(); seq = 0; },
};
