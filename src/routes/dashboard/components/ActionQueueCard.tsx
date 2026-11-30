import { Link } from "react-router-dom";
import { Button } from "@/component/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/component/ui/card";
import { cn } from "@/lib/utils";
import type { ActionQueueItem } from "@/types/dashboard";

export function ActionQueueCard({ items }: { items: ActionQueueItem[] }) {
  return (
    <Card className="border-blue-200 dark:border-blue-900/70">
      <CardHeader className="pb-3">
        <CardTitle className="text-[17px] font-semibold sm:text-lg">Cần xử lý</CardTitle>
      </CardHeader>
      <CardContent className="divide-y divide-border pt-0">
        {items.map((item, idx) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
          >
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-medium text-foreground leading-snug">
                {item.title}
              </p>
              <p
                className={cn(
                  "flex items-center gap-1.5 text-xs font-medium",
                  item.severity === "high" && "text-destructive",
                  item.severity === "medium" && "text-warning",
                  item.severity === "low" && "text-muted-foreground"
                )}
              >
                <span aria-hidden="true">•</span>
                <span>{item.severityLabel}</span>
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <span className="text-base font-semibold text-foreground tabular-nums">
                {item.count}
              </span>
              <Button
                asChild
                size="sm"
                variant={idx === 0 && item.count > 0 ? "default" : "outline"}
                className="min-h-10 px-3.5 sm:min-h-9"
              >
                <Link to={item.targetPath}>Xem</Link>
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
