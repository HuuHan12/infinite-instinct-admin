import { userDate } from "@/utils/userDate";
import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowsClockwise, DownloadSimple, MagnifyingGlass, UserPlus } from "@phosphor-icons/react";
import { PageHeader } from "@/component/shared/PageHeader";
import { EmptyState } from "@/component/shared/EmptyState";
import { ForbiddenPage } from "@/component/shared/ForbiddenPage";
import { Button } from "@/component/ui/button";
import { Card } from "@/component/ui/card";
import { Input } from "@/component/ui/input";
import { Skeleton } from "@/component/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/component/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/component/ui/table";
import { RolesPermissionsPanel } from "./RolesPermissionsPanel";
import { ROLE_LABELS, PLAN_LABELS, STATUS_LABELS } from "@/config/userLabels";
import { useAuth } from "@/contexts/AuthContext";
import { usersService, filterManagedUsers, exportUsersCsv } from "@/services/usersService";
import { formatNumber } from "@/utils/format";
import type { ManagedRole, UsersFilters, UsersScenario, UsersSnapshot } from "@/types/users";
import { UserProfileDrawer, UserAvatar, UserStateBadge } from "./UserProfileDrawer";
import { UserRoleDialog } from "./UserRoleDialog";
import { UserActionDialog } from "./UserActionDialog";

const EMPTY_FILTERS: UsersFilters = { search: "", role: "", login: "", plan: "", status: "" };
const PAGE_SIZE = 8;
const ROLE_KEYS = Object.keys(ROLE_LABELS) as ManagedRole[];
function Filter({ label, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return <label className="flex h-10 items-center gap-2 rounded-lg border border-input bg-card px-3 text-xs text-muted-foreground">{label}<select aria-label={label} className="min-w-0 bg-card py-2 text-sm text-foreground" {...props}>{children}</select></label>;
}
export default function UsersPage() {
  const { user: actorProfile, role: actorRole } = useAuth();
  const [params] = useSearchParams();
  const [data, setData] = React.useState<UsersSnapshot>({ users: [], audit: [], invitations: [] });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [scenario, setScenario] = React.useState<UsersScenario>("normal");
  const [reload, setReload] = React.useState(0);
  const [tab, setTab] = React.useState("users");
  const [period, setPeriod] = React.useState(168);
  const [filters, setFilters] = React.useState(EMPTY_FILTERS);
  const [page, setPage] = React.useState(1);
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [profileId, setProfileId] = React.useState<string | null>(() => params.get("userId"));
  const [dialog, setDialog] = React.useState<"role" | "status" | "invite" | null>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (actorRole !== "ADMIN") return;
    let active = true;
    usersService.list(scenario).then((snapshot) => { if (active) setData(snapshot); }).catch((err: unknown) => { if (active) setError(err instanceof Error ? err.message : "Không tải được danh sách."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [scenario, reload, actorRole]);
  function load(next = scenario) { setLoading(true); setError(null); setScenario(next); setReload((n) => n + 1); }
  function update(patch: Partial<UsersFilters>) { setFilters((old) => ({ ...old, ...patch })); setPage(1); setSelectedIds(new Set()); }
  function toggle(id: string) { setSelectedIds((old) => { const next = new Set(old); if (next.has(id)) next.delete(id); else next.add(id); return next; }); }
  const users = filterManagedUsers(data.users, filters);
  const maxPage = Math.max(1, Math.ceil(users.length / PAGE_SIZE));
  const safePage = Math.min(page, maxPage);
  const start = (safePage - 1) * PAGE_SIZE;
  const visible = users.slice(start, start + PAGE_SIZE);
  const profile = data.users.find((u) => u.id === profileId) ?? null;
  const actor = { id: actorProfile?.id ?? "", name: actorProfile?.name ?? "Quản trị viên demo" };
  const consumers = data.users.filter((u) => !u.internal);
  const activeInPeriod = data.users.filter((u) => Date.parse(u.lastActiveAt) <= Date.parse(usersService.snapshotAt) && Date.parse(u.lastActiveAt) >= (period === 24 ? Date.parse(`${usersService.snapshotAt.slice(0, 10)}T00:00:00+07:00`) : Date.parse(usersService.snapshotAt) - period * 3600000)).length;
  const allowActions = !loading && !error && scenario === "normal";
  function exportCsv() {
    const exported = selectedIds.size ? users.filter((u) => selectedIds.has(u.id)) : users;
    const url = URL.createObjectURL(new Blob([exportUsersCsv(exported)], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a"); link.href = url; link.download = "infinite-instinct-users.csv"; link.click();
    const revoke = URL.revokeObjectURL.bind(URL); window.setTimeout(() => revoke(url), 1000);
    toast.success(`Đã xuất ${exported.length} tài khoản ${selectedIds.size ? "đã chọn" : "theo bộ lọc trên tất cả các trang"}.`);
  }
  if (actorRole !== "ADMIN") return <ForbiddenPage currentRole={actorRole ?? "MODERATOR"} pathname="/admin/users" />;
  return <div className="min-w-0 space-y-5">
    <PageHeader title="Người dùng & Phân quyền" description="Dữ liệu mẫu · Thay đổi chỉ giữ trong phiên ứng dụng và mất khi tải lại." actions={<><div role="group" aria-label="Kỳ hoạt động" className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">{([[24, "Hôm nay"], [168, "7 ngày"], [720, "30 ngày"]] as const).map(([hours, label]) => <Button key={hours} size="sm" variant={period === hours ? "outline" : "ghost"} aria-pressed={period === hours} onClick={() => setPeriod(hours)}>{label}</Button>)}</div><Button size="sm" disabled={loading} onClick={() => load()}><ArrowsClockwise size={15} />Làm mới</Button></>} />
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="space-y-1 text-xs text-muted-foreground"><p className="tabular-nums">{formatNumber(data.users.length)} tài khoản · {data.users.filter((u) => u.internal).length} nhân sự nội bộ · {activeInPeriod} tài khoản có hoạt động trong kỳ</p><p>Kỳ hoạt động tính từ mốc mẫu {userDate(usersService.snapshotAt)}; danh sách vẫn gồm mọi tài khoản.</p></div><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={!allowActions || users.length === 0} onClick={exportCsv}><DownloadSimple size={15} />{selectedIds.size ? `Xuất CSV (${selectedIds.size} đã chọn)` : "Xuất CSV"}</Button><Button size="sm" disabled={!allowActions} onClick={() => setDialog("invite")}><UserPlus size={15} />Mời quản trị viên</Button></div></div>
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList className="h-auto flex-wrap justify-start bg-transparent"><TabsTrigger value="users">Người dùng ({data.users.length})</TabsTrigger><TabsTrigger value="roles">Vai trò & quyền ({ROLE_KEYS.length})</TabsTrigger></TabsList>
      <div className="my-3 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted-foreground">Email là trường riêng; tài khoản thiếu email không được suy diễn từ username.</p><Filter label="Trạng thái demo" value={scenario} onChange={(e) => { setPage(1); setSelectedIds(new Set()); load(e.target.value as UsersScenario); }}><option value="normal">Bình thường</option><option value="empty">Kho rỗng</option><option value="error">Lỗi tải dữ liệu</option></Filter></div>
      {error && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"><p>{error} {data.users.length > 0 && "Giữ dữ liệu cũ; chưa được cập nhật."}</p><Button size="sm" variant="outline" onClick={() => load("normal")}>Thử lại</Button></div>}
      <TabsContent value="users" className="space-y-4">
        <Card className="space-y-3 p-4"><div className="flex flex-wrap justify-between gap-2 text-xs"><h2 className="font-semibold">Phân bố gói khách hàng</h2><span className="text-muted-foreground">{consumers.length} tài khoản khách hàng · không gồm nội bộ</span></div><div role="img" aria-label={`Phân bố gói của ${consumers.length} khách hàng`} className="flex h-2 overflow-hidden rounded-full bg-muted">{(["FREE", "PREMIUM", "PRO"] as const).map((plan) => <span key={plan} style={{ width: `${consumers.length ? consumers.filter((u) => u.plan === plan).length / consumers.length * 100 : 0}%` }} className={plan === "FREE" ? "bg-slate-300" : plan === "PREMIUM" ? "bg-primary" : "bg-foreground"} />)}</div><ul className="flex flex-wrap gap-4 text-xs">{(["FREE", "PREMIUM", "PRO"] as const).map((plan) => <li key={plan} className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${plan === "FREE" ? "bg-slate-300" : plan === "PREMIUM" ? "bg-primary" : "bg-foreground"}`} />{PLAN_LABELS[plan]} <strong className="tabular-nums">{consumers.filter((u) => u.plan === plan).length}</strong></li>)}</ul></Card>
        <div className="flex flex-wrap items-center gap-2"><div className="relative min-w-0 flex-[1_1_240px] sm:max-w-sm"><MagnifyingGlass size={16} className="absolute left-3 top-3 text-muted-foreground" /><Input ref={searchRef} aria-label="Tìm username hoặc email" placeholder="Tìm theo username hoặc email" value={filters.search} onChange={(e) => update({ search: e.target.value })} className="pl-9" /></div><Filter label="Vai trò" value={filters.role} onChange={(e) => update({ role: e.target.value })}><option value="">Tất cả</option>{ROLE_KEYS.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}</Filter><Filter label="Đăng nhập" value={filters.login} onChange={(e) => update({ login: e.target.value })}><option value="">Tất cả</option><option value="GOOGLE">Google</option><option value="EMAIL">Email</option></Filter><Filter label="Gói" value={filters.plan} onChange={(e) => update({ plan: e.target.value })}><option value="">Tất cả</option>{Object.entries(PLAN_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}<option value="INTERNAL">Nội bộ</option></Filter><Filter label="Trạng thái" value={filters.status} onChange={(e) => update({ status: e.target.value })}><option value="">Tất cả</option>{Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Filter><Button size="sm" variant="ghost" onClick={() => update(EMPTY_FILTERS)}>Xóa bộ lọc</Button></div>
        {selectedIds.size > 0 && <p className="text-xs text-primary">Đã chọn {selectedIds.size} tài khoản. CSV sẽ xuất các tài khoản đã chọn.</p>}
        <Card className="min-w-0 overflow-hidden" aria-busy={loading}>
          {loading && data.users.length === 0 ? <div className="space-y-3 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div> : data.users.length === 0 ? <div className="p-4"><EmptyState title={error ? "Chưa tải được tài khoản" : "Chưa có tài khoản"} description={error ? "Thử lại để lấy dữ liệu mẫu." : "Kho mẫu rỗng. Chọn trạng thái demo Bình thường để khôi phục."} /></div> : users.length === 0 ? <div className="p-4"><EmptyState title="Không tìm thấy tài khoản" description="Đổi từ khóa hoặc xóa bộ lọc." actionLabel="Xóa bộ lọc" onAction={() => update(EMPTY_FILTERS)} /></div> : <>
          <Table className="min-w-[1000px]"><TableHeader><TableRow><TableHead><input type="checkbox" aria-label="Chọn tất cả trên trang" checked={visible.every((u) => selectedIds.has(u.id))} ref={(el) => { if (el) el.indeterminate = visible.some((u) => selectedIds.has(u.id)) && !visible.every((u) => selectedIds.has(u.id)); }} onChange={(e) => { const checked = e.target.checked; setSelectedIds((old) => { const next = new Set(old); visible.forEach((u) => { if (checked) next.add(u.id); else next.delete(u.id); }); return next; }); }} /></TableHead><TableHead>Người dùng</TableHead><TableHead>Đăng nhập</TableHead><TableHead>Vai trò</TableHead><TableHead>Gói</TableHead><TableHead>Trạng thái</TableHead><TableHead>Hoạt động gần nhất</TableHead><TableHead>Thao tác</TableHead></TableRow></TableHeader><TableBody>{visible.map((user) => <TableRow key={user.id}><TableCell><input type="checkbox" aria-label={`Chọn ${user.username}`} checked={selectedIds.has(user.id)} onChange={() => toggle(user.id)} /></TableCell><TableCell><div className="flex items-center gap-3"><UserAvatar user={user} /><div className="min-w-0"><p className="font-medium">{user.username}</p><p className="text-xs text-muted-foreground">{user.email ?? "Chưa có email"}</p></div></div></TableCell><TableCell>{user.loginMethod === "GOOGLE" ? "Google" : "Email"}</TableCell><TableCell className="text-primary">{ROLE_LABELS[user.role]}</TableCell><TableCell>{user.internal ? "Nội bộ" : PLAN_LABELS[user.plan]}</TableCell><TableCell><UserStateBadge user={user} /></TableCell><TableCell className="text-xs tabular-nums">{userDate(user.lastActiveAt)}</TableCell><TableCell><Button variant="ghost" size="sm" disabled={!allowActions} aria-label={`Xem hồ sơ ${user.username}`} onClick={(e) => { opener.current = e.currentTarget; setProfileId(user.id); }}>Xem hồ sơ</Button></TableCell></TableRow>)}</TableBody></Table>
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-3 text-xs"><p className="text-muted-foreground tabular-nums">Hiển thị {start + 1}–{Math.min(start + PAGE_SIZE, users.length)} trên {users.length}</p><nav className="flex flex-wrap items-center gap-2" aria-label="Phân trang tài khoản"><Button size="sm" variant="outline" disabled={safePage === 1} onClick={() => setPage(safePage - 1)}>Trước</Button><span className="tabular-nums">Trang {safePage}/{maxPage}</span><Button size="sm" variant="outline" disabled={safePage === maxPage} onClick={() => setPage(safePage + 1)}>Sau</Button></nav></footer>
          </>}
        </Card>
      </TabsContent>
      <TabsContent value="roles"><RolesPermissionsPanel data={data} onOpenUser={(id, button) => { opener.current = button; setProfileId(id); }} /></TabsContent>
    </Tabs>
    <UserProfileDrawer user={profile} audit={data.audit} selfId={actor.id} onClose={() => setProfileId(null)} onReturnFocus={() => (opener.current?.isConnected ? opener.current : searchRef.current)?.focus()} onRole={() => setDialog("role")} onStatus={() => setDialog("status")} />
    {dialog === "role" && profile && <UserRoleDialog key={profile.id} user={profile} actorName={actor.name} onClose={() => setDialog(null)} onConfirm={async (role, reason, notify) => { setData(await usersService.changeRole({ id: profile.id, version: profile.version, role, reason, notify, actor })); setSelectedIds(new Set()); toast.success("Đã đổi vai trò trong mock store; không gửi email thật."); }} />}
    {(dialog === "invite" || dialog === "status" && profile) && <UserActionDialog mode={dialog === "invite" ? "invite" : "status"} user={dialog === "status" ? profile ?? undefined : undefined} onClose={() => setDialog(null)} onInvite={async (email, role, reason) => { setData(await usersService.invite({ email, role, reason, actor })); toast.success("Đã tạo lời mời mô phỏng. Xem tại tab Vai trò & quyền."); }} onStatus={async (reason) => { if (!profile) return; setData(await usersService.changeStatus({ id: profile.id, version: profile.version, reason, actor })); setSelectedIds(new Set()); toast.success("Đã cập nhật trạng thái trong mock store."); }} />}
  </div>;
}
