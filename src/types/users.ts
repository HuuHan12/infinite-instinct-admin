import type { AdminRole } from "@/types";
export type ManagedRole = AdminRole | "EDITOR" | "USER";
export type UserPlan = "FREE" | "PREMIUM" | "PRO";
export type AccountState = "ACTIVE" | "SUSPENDED";
export interface ManagedUser {
  id: string;
  username: string;
  email: string | null;
  emailVerified: boolean;
  loginMethod: "GOOGLE" | "EMAIL";
  role: ManagedRole;
  internal: boolean;
  plan: UserPlan;
  status: AccountState;
  createdAt: string;
  lastActiveAt: string;
  expiresAt: string | null;
  paymentProvider: "payOS" | null;
  trips: number;
  blogs: number;
  reports: number;
  version: number;
}
export interface UserAuditEntry {
  id: string;
  userId: string;
  actorId: string;
  actorName: string;
  at: string;
  action: "ROLE_CHANGED" | "SUSPENDED" | "RESTORED" | "INVITED";
  reason: string;
  before: string;
  after: string;
  notification: "SIMULATED" | "NONE";
}
export interface StaffInvitation { id: string; email: string; role: Exclude<ManagedRole, "USER">; status: "PENDING"; createdAt: string; }
export interface UsersSnapshot { users: ManagedUser[]; audit: UserAuditEntry[]; invitations: StaffInvitation[]; }
export interface UserActor { id: string; name: string; }
export type UsersScenario = "normal" | "empty" | "error";
export interface UsersFilters { search: string; role: string; login: string; plan: string; status: string; }
