import * as React from "react";
import { LockSimple } from "@phosphor-icons/react";
import { ACCESS_LABELS, ROUTE_PERMISSIONS, getRouteAccess, type AccessLevel } from "@/config/permissions";
import { ROLE_LABELS } from "@/config/userLabels";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { Card } from "@/component/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/component/ui/table";
import type { ManagedRole, UsersSnapshot } from "@/types/users";
import { userDate } from "@/utils/userDate";
const STAFF_ROLES = ["ADMIN", "EDITOR", "MODERATOR"] as const;
function AccessBadge({ level }: { level: AccessLevel }) {
  return <Badge variant={level === "full" ? "default" : level === "edit" ? "success" : level === "view" ? "secondary" : "outline"}>{ACCESS_LABELS[level]}</Badge>;
}
export function RolesPermissionsPanel({ data, onOpenUser }: { data: UsersSnapshot; onOpenUser: (id: string, button: HTMLButtonElement) => void }) {
  const routes = Object.values(ROUTE_PERMISSIONS);
  const changes = data.audit.filter((entry) => entry.action === "ROLE_CHANGED").slice(0, 5);
  return <div className="min-w-0 space-y-4">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{STAFF_ROLES.map((role) => <Card key={role} className="space-y-2 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-semibold">{ROLE_LABELS[role]}</h2><span className="text-xs text-muted-foreground tabular-nums">{data.users.filter((u) => u.role === role).length} tài khoản</span></div><p className="text-xs text-muted-foreground">{role === "ADMIN" ? "Toàn quyền hệ thống" : role === "EDITOR" ? "Quản lý nội dung du lịch" : "Duyệt blog và xử lý báo cáo"}</p></Card>)}<div className="flex items-center rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">Người dùng ({data.users.filter((u) => u.role === "USER").length}) không truy cập trang quản trị.</div></div>
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(220px,1fr)]">
      <Card className="min-w-0 overflow-hidden"><header className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4"><h2 className="text-sm font-semibold">Ma trận quyền</h2><div className="flex flex-wrap gap-1.5">{(["full", "edit", "view", "none"] as AccessLevel[]).map((level) => <AccessBadge key={level} level={level} />)}</div></header><Table className="min-w-[650px]"><TableHeader><TableRow><TableHead>Trang</TableHead>{STAFF_ROLES.map((role) => <TableHead key={role}>{ROLE_LABELS[role]}</TableHead>)}</TableRow></TableHeader><TableBody>{routes.map((route, index) => <React.Fragment key={route.path}>{(index === 0 || route.group !== routes[index - 1].group) && <TableRow className="bg-muted/30"><TableCell colSpan={4} className="py-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{route.group}</TableCell></TableRow>}<TableRow><TableCell>{route.title}</TableCell>{STAFF_ROLES.map((role) => <TableCell key={role}><AccessBadge level={getRouteAccess(role, route.path)} /></TableCell>)}</TableRow></React.Fragment>)}</TableBody></Table></Card>
      <aside className="min-w-0 space-y-3"><Card className="space-y-4 p-4"><h2 className="text-sm font-semibold">Thay đổi gần nhất</h2>{changes.length ? <ol className="space-y-4">{changes.map((entry) => { const target = data.users.find((u) => u.id === entry.userId); return <li key={entry.id} className="space-y-2 border-b border-border pb-3 text-xs last:border-0"><p><strong>{entry.actorName}</strong> đổi vai trò {target ? <button className="cursor-pointer text-primary underline" onClick={(e) => onOpenUser(target.id, e.currentTarget)}>{target.username}</button> : entry.userId}</p><p>{ROLE_LABELS[entry.before as ManagedRole] ?? entry.before} → {ROLE_LABELS[entry.after as ManagedRole] ?? entry.after}</p><p className="text-muted-foreground tabular-nums">{userDate(entry.at)}</p><p className="break-words text-muted-foreground">{entry.reason}</p></li>; })}</ol> : <p className="text-xs text-muted-foreground">Chưa có thay đổi vai trò trong dữ liệu mẫu hiện tại.</p>}</Card><Button className="w-full" size="sm" variant="outline" disabled><LockSimple size={14} />Chỉnh sửa ma trận</Button><p className="text-xs leading-relaxed text-muted-foreground">Ma trận cố định trong demo. Chỉnh sửa trực tiếp chưa được hỗ trợ. Quyền UI không thay thế authorization của backend.</p></aside>
    </div>
    <Card className="space-y-3 p-4"><h2 className="text-sm font-semibold">Lời mời mô phỏng chờ xử lý ({data.invitations.length})</h2>{data.invitations.length ? <ul className="space-y-2 text-sm">{data.invitations.map((invite) => <li key={invite.id} className="flex flex-wrap justify-between gap-2"><span className="break-all">{invite.email}</span><span>{ROLE_LABELS[invite.role]} · Chờ chấp nhận (mẫu)</span></li>)}</ul> : <p className="text-xs text-muted-foreground">Chưa có lời mời. Lời mời không tự tạo tài khoản hoặc gửi email.</p>}</Card>
  </div>;
}
