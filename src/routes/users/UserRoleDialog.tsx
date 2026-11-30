import * as React from "react";
import { Button } from "@/component/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/component/ui/dialog";
import { Label } from "@/component/ui/label";
import { Textarea } from "@/component/ui/textarea";
import { ROUTE_PERMISSIONS, canAccessRoute, getRouteAccess, ACCESS_LABELS } from "@/config/permissions";
import { ROLE_LABELS } from "@/config/userLabels";
import type { ManagedRole, ManagedUser } from "@/types/users";

interface Props {
  user: ManagedUser;
  actorName: string;
  onClose: () => void;
  onConfirm: (role: ManagedRole, reason: string, notify: boolean) => Promise<void>;
}
export function UserRoleDialog({ user, actorName, onClose, onConfirm }: Props) {
  const [role, setRole] = React.useState<ManagedRole>(user.role === "USER" ? "MODERATOR" : "USER");
  const [reason, setReason] = React.useState("");
  const [notify, setNotify] = React.useState(Boolean(user.email && user.emailVerified));
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const routes = Object.values(ROUTE_PERMISSIONS);
  const groups = [
    { title: "Sẽ được thêm", items: routes.filter((r) => !canAccessRoute(user.role, r.path) && canAccessRoute(role, r.path)) },
    { title: "Sẽ bị thu hồi", items: routes.filter((r) => canAccessRoute(user.role, r.path) && !canAccessRoute(role, r.path)) },
    { title: "Tiếp tục truy cập", items: routes.filter((r) => canAccessRoute(user.role, r.path) && canAccessRoute(role, r.path)) },
    { title: "Đổi mức quyền trên trang", items: routes.filter((r) => canAccessRoute(user.role, r.path) && canAccessRoute(role, r.path) && getRouteAccess(user.role, r.path) !== getRouteAccess(role, r.path)) },
    { title: "Không truy cập", items: routes.filter((r) => !canAccessRoute(user.role, r.path) && !canAccessRoute(role, r.path)) },
  ];
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(null);
    try { await onConfirm(role, reason, notify); onClose(); }
    catch (err) { setError(err instanceof Error ? err.message : "Không đổi được vai trò."); }
    finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
    <DialogContent aria-describedby={undefined} className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden p-0 sm:p-0">
      <form onSubmit={(event) => void submit(event)} className="flex min-h-0 flex-col">
        <header className="shrink-0 space-y-2 border-b border-border p-5 pr-14"><DialogTitle>Đổi vai trò cho {user.username}?</DialogTitle><p className="text-xs text-muted-foreground">{ROLE_LABELS[user.role]} → {ROLE_LABELS[role]}</p></header>
        <div className="min-h-0 space-y-4 overflow-y-auto p-5">
          <label className="block space-y-2 text-sm font-medium">Vai trò mới<select aria-label="Vai trò mới" className="block h-10 w-full rounded-lg border border-input bg-card px-3" value={role} onChange={(e) => setRole(e.target.value as ManagedRole)} disabled={busy}>{Object.entries(ROLE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <div className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-2">{groups.map((group) => <section key={group.title} className="text-xs"><h3 className="mb-2 font-semibold">{group.title}</h3><ul className="space-y-1 text-muted-foreground">{group.items.length ? group.items.map((r) => <li key={r.path}>{r.title} · {ACCESS_LABELS[getRouteAccess(role, r.path)]}</li>) : <li>Không có</li>}</ul></section>)}</div>
          <p className="text-xs text-muted-foreground">So sánh quyền UI từ cấu hình menu/route dùng chung. Quyền backend phải được kiểm tra khi tích hợp.</p>
          <div className="space-y-2"><Label htmlFor="role-reason">Lý do thay đổi (bắt buộc)</Label><Textarea id="role-reason" required minLength={5} maxLength={500} disabled={busy} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Nhập lý do từ 5 đến 500 ký tự" /></div>
          <label className="flex items-start gap-2 text-xs"><input type="checkbox" className="mt-0.5" checked={notify} disabled={busy || !user.email || !user.emailVerified} onChange={(e) => setNotify(e.target.checked)} /><span>Mô phỏng email thông báo{user.email ? ` cho ${user.email}` : " (chưa có email)"}. Không gửi email thật hoặc lý do nội bộ.</span></label>
          {!user.emailVerified && <p className="text-xs text-muted-foreground">Email chưa xác minh: không mô phỏng thông báo.</p>}
          <p className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-xs leading-relaxed">Thao tác demo được ghi nhật ký với tên {actorName}, thời gian và lý do. Vai trò mới không thay đổi gói, hạn dùng hoặc phương thức đăng nhập.</p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border p-4"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Hủy</Button><Button type="submit" disabled={busy || role === user.role || reason.trim().length < 5}>{busy ? "Đang cập nhật…" : "Xác nhận đổi vai trò"}</Button></footer>
      </form>
    </DialogContent>
  </Dialog>;
}
