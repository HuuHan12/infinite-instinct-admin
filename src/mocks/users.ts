import type { ManagedUser, UserAuditEntry } from "@/types/users";
export const USERS_SNAPSHOT_AT = "2026-11-30T20:00:00+07:00";
const identities = [
  ["adm-01", "hanhuu", "han.huu@example.test", "ADMIN"],
  ["editor-01", "minhthu.edit", "thu.nguyen@example.test", "EDITOR"],
  ["mod-01", "quanghuy.mod", "huy.tran@example.test", "MODERATOR"],
  ["usr-lananh", "lananh_travel", "lananh.pham@example.test", "USER"],
  ["usr-ductrung", "ductrung92", "trung.le92@example.test", "USER"],
  ["usr-maiphuong", "maiphuong.hn", "phuong.do@example.test", "USER"],
  ["usr-tuananh", "tuananh.dn", "tuan.anh@example.test", "USER"],
  ["adm-02", "admin.ops", "ops@example.test", "ADMIN"],
  ["editor-02", "linh.editor", "linh.edit@example.test", "EDITOR"],
  ["mod-02", "bao.mod", "bao.mod@example.test", "MODERATOR"],
] as const;
export const INITIAL_MANAGED_USERS: ManagedUser[] = Array.from({ length: 32 }, (_, i) => {
  const identity = identities[i];
  const role = identity?.[3] ?? "USER";
  const internal = role !== "USER";
  const plan = internal ? "FREE" : i === 3 ? "PREMIUM" : i === 4 ? "PRO" : i % 4 === 0 ? "PRO" : i % 3 === 0 ? "PREMIUM" : "FREE";
  return {
    id: identity?.[0] ?? `usr-demo-${i + 1}`,
    username: identity?.[1] ?? `traveler_${i + 1}`,
    email: i === 12 ? null : identity?.[2] ?? `traveler${i + 1}@example.test`,
    emailVerified: i !== 5 && i !== 12,
    loginMethod: [0, 2, 3, 6].includes(i) || i > 10 && i % 2 === 0 ? "GOOGLE" : "EMAIL",
    role, internal, plan,
    status: i === 6 || i === 21 ? "SUSPENDED" : "ACTIVE",
    createdAt: "2026-03-14T03:30:00Z",
    lastActiveAt: new Date(Date.parse(USERS_SNAPSHOT_AT) - (i < 6 ? i * 4 : i * 12) * 3600000).toISOString(),
    expiresAt: plan === "FREE" ? null : "2026-12-14T13:00:00Z",
    paymentProvider: plan === "FREE" ? null : "payOS",
    trips: i === 3 ? 23 : 5 + i * 2,
    blogs: i === 3 ? 4 : i % 7,
    reports: i === 3 ? 2 : i % 4,
    version: 1,
  };
});

export const INITIAL_USER_AUDIT: UserAuditEntry[] = [{
  id: "audit-fixture-1", userId: "editor-02", actorId: "adm-01", actorName: "Minh Anh", at: "2026-11-30T12:36:00Z",
  action: "ROLE_CHANGED", reason: "Ghi chú mẫu: phân công biên tập nội dung du lịch.", before: "USER", after: "EDITOR", notification: "SIMULATED",
}];
