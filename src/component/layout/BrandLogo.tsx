import { Compass } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export function BrandLogo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border text-[#14314c] dark:text-foreground" aria-hidden="true"><Compass size={27} weight="regular" /></span>
    {!compact && <div className="min-w-0 space-y-1">
      <span className="block whitespace-nowrap text-[18px] font-semibold leading-tight tracking-tight text-[#14314c] dark:text-foreground">Infinite Instinct<span className="text-primary">.</span></span>
      <span className="block whitespace-nowrap text-[8px] font-semibold uppercase leading-relaxed tracking-[0.09em] text-muted-foreground">Mỗi hành trình, một câu chuyện</span>
    </div>}
  </div>;
}
