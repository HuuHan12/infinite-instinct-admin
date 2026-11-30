import * as React from "react";
import { TrendDown, TrendUp } from "@phosphor-icons/react";
import { Card, CardContent } from "@/component/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  delta?: string;
  trend?: "up" | "down" | "neutral";
  hint?: string;
  icon: React.ReactNode;
  className?: string;
}

export function StatCard({
  title,
  value,
  delta,
  trend = "neutral",
  hint,
  icon,
  className,
}: StatCardProps) {
  return (
    <Card className={cn("transition-shadow hover:shadow-md", className)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {title}
            </p>
            <p className="text-[28px] font-semibold leading-tight text-foreground tabular-nums sm:text-[30px]">
              {value}
            </p>
          </div>
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground"
            aria-hidden="true"
          >
            {icon}
          </div>
        </div>
        {(delta || hint) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            {delta ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1 font-medium tabular-nums",
                  trend === "up" && "text-success",
                  trend === "down" && "text-destructive",
                  trend === "neutral" && "text-muted-foreground"
                )}
              >
                {trend === "up" && <TrendUp size={14} weight="bold" aria-hidden="true" />}
                {trend === "down" && <TrendDown size={14} weight="bold" aria-hidden="true" />}
                {delta}
              </span>
            ) : null}
            {hint ? <span className="text-muted-foreground">{hint}</span> : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
