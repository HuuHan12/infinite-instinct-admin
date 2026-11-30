import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Link } from "react-router-dom";
import { Copy, Warning, X } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from "@/component/ui/dialog";
import { redactLogJson } from "@/lib/logRedaction";
import type { AIActivityLog } from "@/types/aiLogs";
import { formatNumber } from "@/utils/format";

interface Props {
  log: AIActivityLog | null;
  onClose: () => void;
  onReturnFocus: () => void;
  onOpenTrip: (id: string) => void;
}

export function AILogDetailDrawer({ log, onClose, onReturnFocus, onOpenTrip }: Props) {
  const [copyState, setCopyState] = React.useState<"idle" | "copied" | "error">("idle");
  if (!log) return null;
  const parameters = redactLogJson(log.parameters);
  const response = redactLogJson(log.response);
  const date = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "medium" }).format(new Date(log.createdAt));
  async function copyRequest() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(log!.requestId);
      setCopyState("copied");
      toast.success("Đã sao chép request ID.");
    } catch {
      setCopyState("error");
      toast.error("Không sao chép được. Anh có thể chọn request ID và sao chép thủ công.");
    }
  }
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => { event.preventDefault(); onReturnFocus(); }}
          className="fixed inset-y-0 right-0 z-50 flex h-dvh w-full flex-col border-l border-border bg-card text-card-foreground shadow-2xl sm:w-[600px] sm:max-w-full"
        >
          <header className="shrink-0 space-y-3 border-b border-border p-5">
            <DialogTitle className="sr-only">Chi tiết nhật ký</DialogTitle>
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <Badge variant={log.status === "OK" ? "success" : log.status === "ERROR" ? "destructive" : "warning"}>{log.status}</Badge>
                <h2 className="break-all font-mono text-sm font-semibold">{log.tool}</h2>
              </div>
              <DialogPrimitive.Close asChild><Button variant="ghost" size="icon" className="h-10 w-10 shrink-0" aria-label="Đóng chi tiết nhật ký"><X size={18} /></Button></DialogPrimitive.Close>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <code className="select-all break-all rounded border border-border bg-muted/40 px-2 py-1 text-xs">{log.requestId}</code>
              <Button variant="ghost" size="sm" onClick={() => void copyRequest()}><Copy size={14} />{copyState === "copied" ? "Đã sao chép" : "Sao chép"}</Button>
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">{date} · {formatNumber(log.durationMs)} ms</p>
            {copyState === "error" && <p role="alert" className="text-xs text-destructive">Clipboard chưa khả dụng. Chọn request ID phía trên để sao chép thủ công.</p>}
          </header>
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
            <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3 text-sm">
              <Warning size={18} className="mt-0.5 shrink-0 text-warning" />
              <div><p className={log.status === "OK" ? "text-success" : "text-destructive"}>{log.message}</p><p className="mt-1 text-xs text-muted-foreground">{log.provider} · HTTP {log.httpStatus} · <code>{log.errorCode ?? "Không có mã lỗi"}</code></p></div>
            </div>
            <section>
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ngữ cảnh · dữ liệu mẫu</h3>
              <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div><dt className="text-xs text-muted-foreground">Người dùng</dt><dd className="mt-1">{log.userLabel}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Gói tại thời điểm gọi</dt><dd className="mt-1"><Badge variant="default">{log.plan}</Badge></dd></div>
                <div><dt className="text-xs text-muted-foreground">Phiên chat (mã mẫu)</dt><dd className="mt-1 break-all font-mono text-xs">{log.sessionId}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Chuyến đi liên quan</dt><dd className="mt-1">{log.tripId ? log.kind === "tools" ? <button className="cursor-pointer text-left text-primary underline underline-offset-2" onClick={() => onOpenTrip(log.tripId!)}>{log.destination} · {log.tripId}</button> : <span>{log.destination} · {log.tripId}</span> : "Không có liên kết"}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Lần thử / tối đa</dt><dd className="mt-1 tabular-nums">{log.attempt}/{log.maxAttempts}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Bước lỗi</dt><dd className="mt-1 break-all font-mono text-xs">{log.failedStep ?? "Không có"}</dd></div>
              </dl>
              {log.kind === "trips" && <p className="mt-4 rounded-lg bg-accent p-3 text-sm">{log.requestSummary}</p>}
            </section>
            <section>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tham số gửi đi</h3><Badge variant="warning">{parameters.count} trường nhạy cảm đã che</Badge></div>
              <pre className="max-w-full overflow-x-auto rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed"><code>{JSON.stringify(parameters.value, null, 2)}</code></pre>
            </section>
            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Phản hồi · {response.count} trường đã che</h3>
              <pre className="max-w-full overflow-x-auto rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed"><code>{JSON.stringify(response.value, null, 2)}</code></pre>
            </section>
            <section><h3 className="mb-2 text-xs font-semibold text-muted-foreground">Fallback</h3><p className="text-sm leading-relaxed">{log.fallback}</p></section>
            <p className="text-xs leading-relaxed text-muted-foreground">Nhật ký mock chỉ đọc. Liên kết bên dưới mở trạng thái dịch vụ mô phỏng; chưa kiểm tra kết nối thật. Không gửi lại request hay tạo lại chuyến đi.</p>
          </div>
          <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border bg-card p-4">
            <Button variant="ghost" onClick={() => void copyRequest()}>Sao chép request ID</Button>
            <Button variant="outline" asChild><Link to={`/admin/system?integration=${log.provider === "Booking/RapidAPI" ? "rapidapi" : log.provider === "Weather fixture" ? "weather" : "ai-planner"}`}>Xem trang tích hợp</Link></Button>
          </footer>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
