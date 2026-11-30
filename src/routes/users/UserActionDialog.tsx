import * as React from "react";
import { Button } from "@/component/ui/button";
import { Input } from "@/component/ui/input";
import { Label } from "@/component/ui/label";
import { Textarea } from "@/component/ui/textarea";
import { Dialog, DialogContent, DialogTitle } from "@/component/ui/dialog";
import { ROLE_LABELS } from "@/config/userLabels";
import type { ManagedRole, ManagedUser } from "@/types/users";
type StaffRole = Exclude<ManagedRole, "USER">;
interface Props { mode: "invite" | "status"; user?: ManagedUser; onClose: () => void; onInvite: (email: string, role: StaffRole, reason: string) => Promise<void>; onStatus: (reason: string) => Promise<void>; }
export function UserActionDialog({ mode, user, onClose, onInvite, onStatus }: Props) {
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState<StaffRole>("MODERATOR");
  const [reason, setReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const title = mode === "invite" ? "Mời quản trị viên" : user?.status === "ACTIVE" ? "Tạm khóa tài khoản" : "Mở khóa tài khoản";
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(null);
    try { if (mode === "invite") await onInvite(email, role, reason); else await onStatus(reason); onClose(); }
    catch (err) { setError(err instanceof Error ? err.message : "Thao tác chưa thành công."); }
    finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent aria-describedby={undefined} className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden p-0 sm:p-0"><form onSubmit={(event) => void submit(event)} className="flex min-h-0 flex-col">
    <header className="shrink-0 border-b border-border p-5 pr-14"><DialogTitle>{title}{user ? ` · ${user.username}` : ""}</DialogTitle></header>
    <div className="min-h-0 space-y-4 overflow-y-auto p-5">
      {mode === "invite" ? <><div className="space-y-2"><Label htmlFor="invite-email">Email nhận lời mời</Label><Input id="invite-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} /></div><label className="block space-y-2 text-sm font-medium">Vai trò được mời<select aria-label="Vai trò được mời" value={role} onChange={(e) => setRole(e.target.value as StaffRole)} disabled={busy} className="block h-10 w-full rounded-lg border border-input bg-card px-3">{(["ADMIN", "EDITOR", "MODERATOR"] as const).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select></label><p className="rounded-lg bg-accent p-3 text-xs leading-relaxed">Chỉ tạo lời mời chờ xử lý trong mock store. Không gửi email, không tạo tài khoản và không cấp quyền ngay.</p></> : <p className="text-sm text-muted-foreground">Thao tác chỉ cập nhật trạng thái trong phiên demo. Khôi phục không tự xác minh email; gói và hạn dùng được giữ nguyên.</p>}
      <div className="space-y-2"><Label htmlFor="user-action-reason">Lý do (bắt buộc)</Label><Textarea id="user-action-reason" required minLength={5} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} disabled={busy} /></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
    <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border p-4"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Hủy</Button><Button type="submit" variant={mode === "status" && user?.status === "ACTIVE" ? "destructive" : "default"} disabled={busy || reason.trim().length < 5 || mode === "invite" && !email.trim()}>{busy ? "Đang xử lý…" : mode === "invite" ? "Tạo lời mời mô phỏng" : "Xác nhận"}</Button></footer>
  </form></DialogContent></Dialog>;
}
