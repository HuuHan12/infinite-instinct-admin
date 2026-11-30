import {
  CheckCircle,
  Clock,
  Prohibit,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react";
import { Badge, type BadgeProps } from "@/component/ui/badge";

type StatusTone = "success" | "warning" | "destructive" | "secondary" | "default";

interface StatusConfig {
  label: string;
  variant: BadgeProps["variant"];
  tone: StatusTone;
}

const STATUS_MAP: Record<string, StatusConfig> = {
  active: { label: "Hoạt động", variant: "success", tone: "success" },
  published: { label: "Đã xuất bản", variant: "success", tone: "success" },
  succeeded: { label: "Thành công", variant: "success", tone: "success" },
  success: { label: "Thành công", variant: "success", tone: "success" },

  pending: { label: "Chờ xử lý", variant: "warning", tone: "warning" },
  review: { label: "Chờ duyệt", variant: "warning", tone: "warning" },
  fallback: { label: "Fallback", variant: "warning", tone: "warning" },
  rate_limited: { label: "Giới hạn tốc độ", variant: "warning", tone: "warning" },

  suspended: { label: "Tạm khóa", variant: "destructive", tone: "destructive" },
  failed: { label: "Thất bại", variant: "destructive", tone: "destructive" },
  error: { label: "Lỗi", variant: "destructive", tone: "destructive" },

  draft: { label: "Bản nháp", variant: "secondary", tone: "secondary" },
  archived: { label: "Lưu trữ", variant: "secondary", tone: "secondary" },
  refunded: { label: "Đã hoàn tiền", variant: "secondary", tone: "secondary" },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_MAP[status] ?? {
    label: status,
    variant: "outline" as const,
    tone: "default" as const,
  };

  return (
    <Badge variant={cfg.variant}>
      {cfg.tone === "success" && <CheckCircle size={13} weight="fill" aria-hidden="true" />}
      {cfg.tone === "warning" && <Clock size={13} weight="fill" aria-hidden="true" />}
      {cfg.tone === "destructive" &&
        (status === "suspended" ? (
          <Prohibit size={13} weight="fill" aria-hidden="true" />
        ) : (
          <XCircle size={13} weight="fill" aria-hidden="true" />
        ))}
      {cfg.tone === "secondary" && <WarningCircle size={13} weight="fill" aria-hidden="true" />}
      <span>{cfg.label}</span>
    </Badge>
  );
}
