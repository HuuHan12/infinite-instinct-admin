import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Link } from "react-router-dom";
import { billingService } from "@/services/billingService";
import type { BillingActionKind } from "@/types/billing";
import { X } from "@phosphor-icons/react";
import { Button } from "@/component/ui/button";
import { Badge } from "@/component/ui/badge";
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from "@/component/ui/dialog";
import { Label } from "@/component/ui/label";
import { Textarea } from "@/component/ui/textarea";
import { ORDER_KIND_LABELS, ORDER_STATUS_LABELS, PLAN_PRICES } from "@/config/billing";
import { PLAN_LABELS } from "@/config/userLabels";
import { formatVND } from "@/utils/format";
import { userDate } from "@/utils/userDate";
import type { BillingOrder, OrderStatus } from "@/types/billing";
export function OrderBadge({ status }: { status: OrderStatus }) { return <Badge variant={status === "CONFIRMED" ? "success" : status === "REVIEW" ? "warning" : status === "CANCELLED" ? "destructive" : status === "PENDING" ? "default" : "secondary"}>{ORDER_STATUS_LABELS[status]}</Badge>; }
export function BillingOrderDrawer({ order, onClose, onReturnFocus, onReview, onAction }: { order: BillingOrder | null; onClose: () => void; onReturnFocus: () => void; onReview: (text: string) => Promise<void>; onAction: (kind: BillingActionKind, reason: string) => Promise<void> }) {
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [actionKind, setActionKind] = React.useState<BillingActionKind | null>(null);
  const [reason, setReason] = React.useState("");
  const [message, setMessage] = React.useState<string | null>(null);
  if (!order) return null;
  const history = billingService.getActions(order.id);
  const difference = (order.receivedVND ?? 0) - order.dueVND;
  const labels: Record<BillingActionKind, string> = { RECHECK: "Kiểm tra lại trạng thái với payOS", REFUND_REQUEST: "Tạo yêu cầu hoàn tiền", SUPPLEMENT_REQUEST: "Tạo yêu cầu thanh toán bổ sung" };
  async function perform(kind: BillingActionKind) {
    setBusy(true); setError(null); setMessage(null);
    try { await onAction(kind, reason); setActionKind(null); setReason(""); setMessage(kind === "RECHECK" ? "Đã kiểm tra fixture; trạng thái thanh toán giữ nguyên." : "Đã tạo yêu cầu mô phỏng trong phiên. Chưa gửi ra bên ngoài."); }
    catch (err) { setError(err instanceof Error ? err.message : "Không thực hiện được thao tác."); }
    finally { setBusy(false); }
  }
  const remainingRatio = (Date.parse(order.periodEnd) - Date.parse(order.createdAt)) / (Date.parse(order.periodEnd) - Date.parse(order.periodStart));
  async function save() { setBusy(true); setError(null); try { await onReview(note); setNote(""); } catch (err) { setError(err instanceof Error ? err.message : "Không lưu được ghi chú."); } finally { setBusy(false); } }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogPortal><DialogOverlay /><DialogPrimitive.Content aria-describedby={undefined} onEscapeKeyDown={(e) => { if (busy) e.preventDefault(); }} onCloseAutoFocus={(e) => { e.preventDefault(); onReturnFocus(); }} className="fixed inset-y-0 right-0 z-50 flex h-dvh w-full flex-col border-l border-border bg-card shadow-2xl sm:w-[580px] sm:max-w-full">
    <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border p-5"><div className="space-y-2"><DialogTitle>Chi tiết đơn thanh toán</DialogTitle><p className="select-all text-sm font-semibold tabular-nums">{order.id}</p><OrderBadge status={order.status} /></div><DialogPrimitive.Close asChild><Button disabled={busy} variant="ghost" size="icon" aria-label="Đóng chi tiết đơn"><X size={18} /></Button></DialogPrimitive.Close></header>
    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
      <p className="rounded-lg bg-accent p-3 text-xs leading-relaxed">Dữ liệu minh họa payOS / ACB ••••6821. Không có giao dịch, webhook hay xác nhận nhận tiền thật.</p>
      {order.status === "REVIEW" && <p className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm">{difference < 0 ? `Số tiền nhận được thấp hơn phải trả ${formatVND(-difference)}.` : `Số tiền nhận được cao hơn phải trả ${formatVND(difference)}.`} Cần đối soát; đơn này chưa kích hoạt gói.</p>}
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 text-sm"><dt className="text-muted-foreground">Người dùng</dt><dd className="break-all"><Link className="mb-2 block text-xs text-primary underline" to={`/admin/users?userId=${encodeURIComponent(order.userId)}`}>Xem hồ sơ người dùng</Link>{order.username}<p className="mt-1 text-xs text-muted-foreground">{order.email ?? "Chưa có email"}</p></dd><dt className="text-muted-foreground">Loại đơn</dt><dd>{ORDER_KIND_LABELS[order.kind]}</dd><dt className="text-muted-foreground">Gói đích</dt><dd>{PLAN_LABELS[order.plan]}</dd><dt className="text-muted-foreground">Giá niêm yết</dt><dd className="tabular-nums">{formatVND(order.listedVND)}</dd><dt className="text-muted-foreground">Phải thanh toán</dt><dd className="font-semibold tabular-nums">{formatVND(order.dueVND)}</dd><dt className="text-muted-foreground">Thực nhận</dt><dd className="font-semibold tabular-nums">{order.receivedVND === null ? "Chưa ghi nhận" : formatVND(order.receivedVND)}</dd><dt className="text-muted-foreground">Tạo đơn</dt><dd className="tabular-nums">{userDate(order.createdAt)}</dd><dt className="text-muted-foreground">Xác nhận</dt><dd className="tabular-nums">{order.confirmedAt ? userDate(order.confirmedAt) : "Chưa xác nhận"}</dd><dt className="text-muted-foreground">Mã payOS mẫu</dt><dd className="break-all font-mono text-xs">{order.paymentId}</dd><dt className="text-muted-foreground">Tham chiếu ACB</dt><dd className="break-all font-mono text-xs">{order.bankReference ?? "Không có"}</dd></dl>
      {order.kind === "UPGRADE" && <section className="space-y-2 rounded-xl border border-border p-4 text-sm"><h3 className="font-semibold">Phí nâng cấp theo thời gian còn lại</h3><p>Chênh lệch gói: {formatVND(PLAN_PRICES.PRO)} − {formatVND(PLAN_PRICES.PREMIUM)} = {formatVND(PLAN_PRICES.PRO - PLAN_PRICES.PREMIUM)}.</p><p className="text-xs tabular-nums">Kỳ gốc: {userDate(order.periodStart)} → {userDate(order.periodEnd)}.</p><p className="tabular-nums">Phần thời gian còn lại (xấp xỉ): {(remainingRatio * 100).toFixed(2).replace(".", ",")}%.</p><p className="tabular-nums">Phí = chênh lệch × tỷ lệ còn lại, làm tròn đến đồng: <strong>{formatVND(order.dueVND)}</strong>.</p><p>Hạn cũ được giữ: {userDate(order.periodEnd)}. Không bắt đầu lại kỳ thuê bao.</p><p className="text-xs text-muted-foreground">Công thức minh họa cho fixture; số tiền thanh toán thật phải do backend quyết định.</p></section>}
      {order.status === "REVIEW" && <section className="space-y-2 rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm"><h3 className="font-semibold">Cần đối soát</h3><p>Thực nhận khác số phải thanh toán. Đơn chưa được ghi nhận vào doanh thu đã xác nhận và chưa làm thay đổi subscription.</p><p className="tabular-nums">Chênh lệch: {formatVND((order.receivedVND ?? 0) - order.dueVND)}.</p></section>}
      <section className="space-y-3"><h3 className="text-sm font-semibold">Ghi chú đối soát nội bộ ({order.reviewNotes.length})</h3>{order.reviewNotes.length ? <ol className="space-y-3">{order.reviewNotes.map((n) => <li key={n.id} className="rounded-lg border border-border p-3 text-xs"><p className="font-medium">{n.actor} · {userDate(n.at)}</p><p className="mt-2 break-words text-muted-foreground">{n.text}</p></li>)}</ol> : <p className="text-xs text-muted-foreground">Chưa có ghi chú.</p>}{order.status === "REVIEW" && <div className="space-y-2"><Label htmlFor="billing-review">Ghi chú rà soát (5–500 ký tự)</Label><Textarea id="billing-review" value={note} onChange={(e) => setNote(e.target.value)} minLength={5} maxLength={500} disabled={busy} /><p className="text-xs text-muted-foreground">Lưu ghi chú không xác nhận nhận tiền, không đổi trạng thái đơn hoặc gói người dùng.</p></div>}</section>
      <section className="space-y-3 rounded-xl border border-border p-4"><h3 className="text-sm font-semibold">Thao tác đối soát · mô phỏng</h3><Button variant="outline" size="sm" disabled={busy} onClick={() => void perform("RECHECK")}>{busy ? "Đang xử lý…" : labels.RECHECK}</Button>
        {order.status === "REVIEW" && <div className="flex flex-wrap gap-2">{(["REFUND_REQUEST", "SUPPLEMENT_REQUEST"] as const).map((kind) => <Button key={kind} variant="outline" size="sm" disabled={busy || history.some((a) => a.kind !== "RECHECK") || (kind === "REFUND_REQUEST" ? !order.receivedVND : difference >= 0)} onClick={() => { setActionKind(kind); setReason(""); }}>{labels[kind]}</Button>)}</div>}
        {actionKind && <div className="space-y-3 rounded-lg bg-muted p-3"><h4 className="text-sm font-semibold">{labels[actionKind]} (mô phỏng)</h4><p className="text-sm tabular-nums">Số tiền: {formatVND(actionKind === "REFUND_REQUEST" ? order.receivedVND ?? 0 : -difference)}</p><Label htmlFor="billing-action-reason">Lý do yêu cầu (5–500 ký tự)</Label><Textarea id="billing-action-reason" value={reason} maxLength={500} disabled={busy} onChange={(e) => setReason(e.target.value)} /><p className="text-xs text-muted-foreground">Chỉ lưu yêu cầu nội bộ trong phiên; không hoàn tiền, không tạo link payOS thật và không kích hoạt gói.</p><div className="flex flex-wrap gap-2"><Button size="sm" disabled={busy || reason.trim().length < 5} onClick={() => void perform(actionKind)}>Xác nhận tạo yêu cầu mẫu</Button><Button size="sm" variant="ghost" disabled={busy} onClick={() => setActionKind(null)}>Hủy</Button></div></div>}
        <p className="text-xs text-muted-foreground">Không thể xác nhận thủ công đã nhận tiền. Chỉ webhook xác thực từ hệ thống thật mới có thể xác nhận khi tích hợp backend.</p>
      </section>
      {history.length > 0 && <section className="space-y-3"><h3 className="text-sm font-semibold">Lịch sử thao tác mô phỏng</h3>{history.map((a) => <article key={a.id} className="space-y-2 rounded-lg border border-border p-3 text-xs"><p className="font-semibold">{labels[a.kind]} · {a.actor}</p><p className="text-muted-foreground tabular-nums">{userDate(a.at)}{a.amountVND !== null && ` · ${formatVND(a.amountVND)}`}</p>{a.note && <p className="break-words">{a.note}</p>}<p>{a.result}</p></article>)}</section>}
      {message && <p role="status" className="rounded-lg bg-accent p-3 text-sm">{message}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
    <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border p-4">{order.status === "REVIEW" && <Button disabled={busy || note.trim().length < 5} onClick={() => void save()}>{busy ? "Đang lưu…" : "Lưu ghi chú đối soát"}</Button>}<Button disabled={busy} variant="outline" onClick={onClose}>Đóng</Button></footer>
  </DialogPrimitive.Content></DialogPortal></Dialog>;
}
