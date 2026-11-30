import { Badge } from "@/component/ui/badge";
import { cn } from "@/lib/utils";
import type { PlaceStatus } from "@/types/places";

const STATUS_CONFIG: Record<
  PlaceStatus,
  { label: string; variant: "success" | "warning" | "secondary" | "outline"; dotClass: string }
> = {
  published: {
    label: "Đang hiển thị",
    variant: "success",
    dotClass: "bg-success",
  },
  review: {
    label: "Chờ duyệt",
    variant: "warning",
    dotClass: "bg-warning",
  },
  draft: {
    label: "Nháp",
    variant: "outline",
    dotClass: "bg-slate-400",
  },
  hidden: {
    label: "Ngừng hiển thị",
    variant: "secondary",
    dotClass: "bg-slate-500",
  },
};

export function PlaceStatusBadge({ status }: { status: PlaceStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <Badge variant={cfg.variant} className="gap-1.5 font-medium">
      <span className={cn("h-1.5 w-1.5 rounded-full", cfg.dotClass)} aria-hidden="true" />
      <span>{cfg.label}</span>
    </Badge>
  );
}
