import { Link } from "react-router-dom";
import { ArrowRight, ClockCounterClockwise, Flag } from "@phosphor-icons/react";
import { EmptyState } from "@/component/shared/EmptyState";
import { Badge } from "@/component/ui/badge";
import { getPlaceCheckInfo } from "@/mocks/places";
import { PlaceStatusBadge } from "@/routes/places/components/PlaceStatusBadge";
import type { PlaceItem } from "@/types/places";

export function PlaceHistoryTab({ place }: { place: PlaceItem }) {
  const checkInfo = getPlaceCheckInfo(place.lastCheckedAt);

  return (
    <div className="space-y-4">
      {/* Place Summary Block above timeline */}
      <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-foreground">{place.name}</p>
            <p className="text-xs text-muted-foreground">{place.location}</p>
          </div>
          <PlaceStatusBadge status={place.status} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-2.5 text-xs text-muted-foreground">
          <span>
            Kiểm tra gần nhất:{" "}
            <strong className="font-medium text-foreground tabular-nums">
              {checkInfo.formattedDate}
            </strong>
          </span>
          <span>
            Tổng bản ghi:{" "}
            <strong className="font-medium text-foreground tabular-nums">
              {place.revisions.length}
            </strong>
          </span>
        </div>
      </div>

      {/* Timeline (newest first) */}
      {place.revisions.length === 0 ? (
        <EmptyState
          title="Chưa có lịch sử thay đổi"
          description="Mọi chỉnh sửa thông tin, đổi trạng thái hoặc đánh dấu kiểm tra sẽ hiển thị tại đây."
          icon={<ClockCounterClockwise size={22} />}
        />
      ) : (
        <ol className="relative space-y-4 border-l border-border pl-4 ml-2">
          {place.revisions.map((rev) => (
            <li key={rev.id} className="relative space-y-1.5">
              <span
                className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-primary"
                aria-hidden="true"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground">{rev.actor}</span>
                <span className="text-muted-foreground tabular-nums">{rev.at}</span>
              </div>
              <p className="text-sm text-foreground">{rev.action}</p>

              {rev.changes && rev.changes.length > 0 ? (
                <div className="space-y-1 rounded-lg border border-border bg-muted/30 p-2.5 text-xs">
                  {rev.changes.map((chg, idx) => (
                    <div
                      key={`${rev.id}-chg-${idx}`}
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      <span className="font-medium text-muted-foreground">{chg.field}:</span>
                      <span className="line-through text-muted-foreground">{chg.before}</span>
                      <ArrowRight size={12} className="text-muted-foreground" aria-hidden="true" />
                      <span className="font-medium text-foreground">{chg.after}</span>
                    </div>
                  ))}
                </div>
              ) : null}

              {rev.reportRef ? (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-2 text-xs">
                  <Flag size={13} className="shrink-0 text-warning" aria-hidden="true" />
                  <span className="text-muted-foreground">
                    Nguồn báo cáo:{" "}
                    <Link
                      to={`/admin/places/reports?reportId=${rev.reportRef.code}`}
                      className="font-mono font-semibold text-primary hover:underline"
                    >
                      {rev.reportRef.code}
                    </Link>{" "}
                    ({rev.reportRef.summary})
                  </span>
                  <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                    Trang báo cáo chưa triển khai
                  </Badge>
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
