import type { ManagedRole, ManagedUser, UserPlan } from "@/types/users";
export const ROLE_LABELS: Record<ManagedRole, string> = { ADMIN: "Quản trị viên", EDITOR: "Biên tập viên", MODERATOR: "Kiểm duyệt viên", USER: "Người dùng" };
export const PLAN_LABELS: Record<UserPlan, string> = { FREE: "Miễn phí", PREMIUM: "Premium", PRO: "Pro" };
export function accountStatus(user: ManagedUser) { return user.status === "SUSPENDED" ? "suspended" : !user.emailVerified ? "unverified" : "active"; }
export const STATUS_LABELS = { active: "Hoạt động", suspended: "Tạm khóa", unverified: "Chưa xác minh" };
