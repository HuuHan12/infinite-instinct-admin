import { ClockCounterClockwise } from "@phosphor-icons/react";
import { EmptyState } from "@/component/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/component/ui/card";
import type { AdminActivityItem } from "@/types/dashboard";

export function AdminActivityCard({ activities }: { activities: AdminActivityItem[] }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-[17px] font-semibold sm:text-lg">
          Hoạt động quản trị gần đây
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {activities.length === 0 ? (
          <EmptyState
            title="Chưa có hoạt động"
            description="Nhật ký thao tác của quản trị viên sẽ hiển thị tại đây."
            icon={<ClockCounterClockwise size={20} />}
          />
        ) : (
          <ul className="divide-y divide-border">
            {activities.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm text-foreground">
                    <span className="font-semibold">{item.actor}</span>{" "}
                    <span className="text-muted-foreground">{item.action.toLowerCase()}</span>
                  </p>
                  <p className="truncate text-xs font-medium text-primary">
                    {item.target}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {item.timeAgo}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
