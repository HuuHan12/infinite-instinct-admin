import * as React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Check, Copy, LockSimple } from "@phosphor-icons/react";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { Card, CardContent } from "@/component/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/component/ui/dialog";
import { Label } from "@/component/ui/label";
import { Textarea } from "@/component/ui/textarea";
import {
  getFallbackRouteForRole,
  getRoutePolicy,
} from "@/config/permissions";
import type { AdminRole } from "@/types";

interface ForbiddenPageProps {
  currentRole: AdminRole;
  pathname?: string;
}

export function ForbiddenPage({ currentRole, pathname }: ForbiddenPageProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const targetPath = pathname ?? location.pathname;

  const policy = getRoutePolicy(targetPath);
  const fallback = getFallbackRouteForRole(currentRole);

  const [requestOpen, setRequestOpen] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const [copied, setCopied] = React.useState(false);

  const requestSummary = React.useMemo(() => {
    const trimmedReason = reason.trim() || "(Chưa nhập lý do cụ thể)";
    return [
      `Yêu cầu cấp quyền truy cập Admin_Travel (mô phỏng)`,
      `- Trang cần truy cập: ${policy.title} (${policy.path})`,
      `- Vai trò hiện tại: ${currentRole}`,
      `- Vai trò được phép: ${
        policy.defined ? policy.allowedRoles.join(", ") : "Chưa định nghĩa"
      }`,
      `- Lý do: ${trimmedReason}`,
    ].join("\n");
  }, [policy, currentRole, reason]);

  const handleCopyRequest = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(requestSummary);
      }
      setCopied(true);
      toast.success("Đã sao chép nội dung yêu cầu để gửi cho quản trị viên.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.info("Không thể tự động sao chép; bạn có thể chọn và sao chép thủ công nội dung bên dưới.");
    }
  };

  return (
    <div className="flex min-h-[calc(100dvh-10rem)] items-center justify-center p-2 sm:p-4">
      <Card className="w-full max-w-[480px] shadow-sm">
        <CardContent className="flex flex-col items-center p-6 text-center sm:p-8">
          <div
            className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"
            aria-hidden="true"
          >
            <LockSimple size={24} weight="regular" />
          </div>

          <h1 className="text-xl font-semibold leading-snug text-foreground sm:text-[22px]">
            Bạn không có quyền truy cập trang này
          </h1>

          {policy.defined ? (
            <div className="mt-3 space-y-1.5 text-sm leading-relaxed text-muted-foreground">
              <p>
                Trang <strong className="font-semibold text-foreground">{policy.title}</strong>{" "}
                chỉ dành cho vai trò{" "}
                <span className="inline-flex flex-wrap items-center justify-center gap-1 align-middle">
                  {policy.allowedRoles.map((r) => (
                    <Badge
                      key={r}
                      variant="secondary"
                      className="rounded-md px-1.5 py-0 font-mono text-xs font-semibold text-foreground"
                    >
                      {r}
                    </Badge>
                  ))}
                </span>
                .
              </p>
              <p>
                Vai trò hiện tại của bạn:{" "}
                <Badge
                  variant="secondary"
                  className="rounded-md px-1.5 py-0 font-mono text-xs font-semibold text-foreground"
                >
                  {currentRole}
                </Badge>
                .
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-1.5 text-sm leading-relaxed text-muted-foreground">
              <p>
                Đường dẫn{" "}
                <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">
                  {policy.path}
                </code>{" "}
                chưa được định nghĩa chính sách phân quyền trong cấu hình.
              </p>
              <p>
                Vai trò hiện tại của bạn:{" "}
                <Badge
                  variant="secondary"
                  className="rounded-md px-1.5 py-0 font-mono text-xs font-semibold text-foreground"
                >
                  {currentRole}
                </Badge>
                .
              </p>
            </div>
          )}

          <div className="mt-6 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:justify-center">
            <Button
              type="button"
              onClick={() => navigate(fallback.path)}
              className="w-full sm:w-auto"
            >
              {fallback.label}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCopied(false);
                setRequestOpen(true);
              }}
              className="w-full sm:w-auto"
            >
              Yêu cầu quyền truy cập
            </Button>
          </div>

          <p className="mt-5 text-[11px] leading-relaxed text-muted-foreground">
            Kiểm soát hiển thị giao diện mô phỏng · Khi tích hợp thật, BE phải kiểm tra quyền cho từng API.
          </p>
        </CardContent>
      </Card>

      {/* Request Access Instructions Modal (Mock only, no auto-elevation) */}
      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
        <DialogContent className="max-w-md gap-4 p-5 sm:p-6">
          <DialogHeader className="pr-8">
            <DialogTitle>Hướng dẫn yêu cầu quyền truy cập</DialogTitle>
            <DialogDescription>
              Môi trường demo chưa kết nối BE nên không gửi yêu cầu thật và không tự động thay đổi vai trò của bạn. Vui lòng sao chép nội dung dưới đây gửi quản trị viên.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-sm">
            <div className="rounded-xl border border-border bg-muted/30 p-3 text-xs space-y-1">
              <p>
                <span className="text-muted-foreground">Trang cần vào:</span>{" "}
                <strong className="text-foreground">
                  {policy.title} ({policy.path})
                </strong>
              </p>
              <p>
                <span className="text-muted-foreground">Vai trò hiện tại:</span>{" "}
                <strong className="font-mono text-foreground">{currentRole}</strong>
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="request-access-reason">Lý do cần truy cập</Label>
              <Textarea
                id="request-access-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="VD: Cần tra cứu lịch sử giao dịch gói Pro để hỗ trợ khách hàng..."
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                Nội dung sao chép (không chứa token/thông tin nhạy cảm)
              </p>
              <pre className="max-h-36 overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-muted/40 p-2.5 text-xs text-foreground">
                {requestSummary}
              </pre>
            </div>
          </div>

          <DialogFooter className="pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRequestOpen(false)}
            >
              Đóng
            </Button>
            <Button type="button" onClick={() => void handleCopyRequest()}>
              {copied ? (
                <>
                  <Check size={15} aria-hidden="true" />
                  <span>Đã sao chép</span>
                </>
              ) : (
                <>
                  <Copy size={15} aria-hidden="true" />
                  <span>Sao chép nội dung yêu cầu</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
