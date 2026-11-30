import { cn } from "@/lib/utils";

export function BrandLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path d="M12 3L20 19L12 15L4 19L12 3Z" fill="currentColor" />
          <circle cx="12" cy="20.5" r="1.75" fill="#F97316" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="block text-sm font-semibold text-foreground">
            Infinite Instinct
          </span>
          <span className="block text-[11px] font-medium text-muted-foreground">
            Quản trị
          </span>
        </div>
      )}
    </div>
  );
}
