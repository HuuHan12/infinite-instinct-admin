import { Link } from "react-router-dom";
import { EmptyState } from "@/component/shared/EmptyState";
import { StatusBadge } from "@/component/shared/StatusBadge";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/component/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/component/ui/table";
import type { LatestPlaceReport } from "@/types/dashboard";

export function LatestReportsTable({ reports }: { reports: LatestPlaceReport[] }) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-[17px] font-semibold sm:text-lg">
          5 báo cáo mới nhất
        </CardTitle>
        <Button asChild variant="ghost" size="sm" className="h-8 text-xs">
          <Link to="/admin/places/reports">Xem tất cả</Link>
        </Button>
      </CardHeader>

      <CardContent className="p-0 sm:px-5 sm:pb-5">
        {reports.length === 0 ? (
          <div className="p-4 sm:p-0">
            <EmptyState
              title="Không có báo cáo mới"
              description="Hiện chưa ghi nhận báo cáo sai lệch thông tin địa điểm nào."
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã</TableHead>
                <TableHead>Địa điểm</TableHead>
                <TableHead>Mức độ</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Thời gian</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell className="font-mono text-xs font-semibold">
                    {report.code}
                  </TableCell>
                  <TableCell>
                    <div className="max-w-[200px] sm:max-w-[240px]">
                      <p className="truncate font-medium text-foreground" title={report.placeName}>
                        {report.placeName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground" title={report.issueType}>
                        {report.issueType}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        report.severity === "high"
                          ? "destructive"
                          : report.severity === "medium"
                          ? "warning"
                          : "secondary"
                      }
                    >
                      {report.severityLabel}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={report.status} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">
                    {report.reportedAt}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs">
                      <Link to={`/admin/places/reports?reportId=${report.code}`}>Xem</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
