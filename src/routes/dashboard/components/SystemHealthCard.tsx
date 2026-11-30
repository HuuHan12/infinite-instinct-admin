import { Card, CardContent, CardHeader, CardTitle } from "@/component/ui/card";
import { cn } from "@/lib/utils";
import type { SystemHealthItem } from "@/types/dashboard";

export function SystemHealthCard({ items }: { items: SystemHealthItem[] }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-[17px] font-semibold sm:text-lg">
          Tình trạng hệ thống
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3.5 pt-0">
        {items.map((item) => (
          <div key={item.id} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">{item.label}</span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 font-medium tabular-nums",
                  item.tone === "healthy" && "text-success",
                  item.tone === "warning" && "text-warning",
                  item.tone === "neutral" && "text-foreground"
                )}
              >
                {item.tone !== "neutral" ? (
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      item.tone === "healthy" ? "bg-success" : "bg-warning"
                    )}
                    aria-hidden="true"
                  />
                ) : null}
                <span>{item.statusText}</span>
              </span>
            </div>

            {typeof item.progressPercent === "number" ? (
              <div
                className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuenow={item.progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={item.label}
              >
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${item.progressPercent}%` }}
                />
              </div>
            ) : null}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
