import * as React from "react";
import {
  ArrowsClockwise,
  Cpu,
  Gauge,
  Pause,
  Play,
  Warning,
} from "@phosphor-icons/react";
import { AILatencyChart } from "@/component/charts/AILatencyChart";
import { PageHeader } from "@/component/shared/PageHeader";
import { StatCard } from "@/component/shared/StatCard";
import { StatusBadge } from "@/component/shared/StatusBadge";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/component/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/component/ui/select";
import { Skeleton } from "@/component/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/component/ui/table";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { adminService } from "@/services/adminService";
import type { AIRequestLog, AITelemetryPoint } from "@/types";
import { formatDateTime, formatLatency, formatNumber } from "@/utils/format";

export default function AIMonitoringPage() {
  const reducedMotion = useReducedMotion();
  const [loading, setLoading] = React.useState(true);
  const [telemetry, setTelemetry] = React.useState<AITelemetryPoint[]>([]);
  const [logs, setLogs] = React.useState<AIRequestLog[]>([]);
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [livePaused, setLivePaused] = React.useState(reducedMotion);
  const [lastUpdated, setLastUpdated] = React.useState(() => new Date().toISOString());

  const loadData = React.useCallback(async () => {
    const res = await adminService.getAIMonitoring();
    setTelemetry(res.telemetry);
    setLogs(res.logs);
    setLastUpdated(new Date().toISOString());
    setLoading(false);
  }, []);

  React.useEffect(() => {
    let active = true;
    adminService.getAIMonitoring().then((res) => {
      if (active) {
        setTelemetry(res.telemetry);
        setLogs(res.logs);
        setLastUpdated(new Date().toISOString());
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    if (livePaused) return;
    const timer = window.setInterval(() => {
      setTelemetry((prev) =>
        prev.map((pt, idx) =>
          idx === prev.length - 1
            ? {
                ...pt,
                latencyP50: Math.max(360, pt.latencyP50 + Math.round((Math.random() - 0.5) * 40)),
                latencyP95: Math.max(920, pt.latencyP95 + Math.round((Math.random() - 0.5) * 90)),
              }
            : pt
        )
      );
      setLastUpdated(new Date().toISOString());
    }, 5000);
    return () => window.clearInterval(timer);
  }, [livePaused]);

  const filteredLogs = React.useMemo(() => {
    if (statusFilter === "all") return logs;
    return logs.filter((l) => l.status === statusFilter);
  }, [logs, statusFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Giám sát AI Planner"
        description="Theo dõi độ trễ mô hình, tiêu thụ token, fallback và nhật ký xử lý theo thời gian thực."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={livePaused ? "secondary" : "success"}>
              {livePaused ? "Đã tạm dừng" : "Live 5s"} • {formatDateTime(lastUpdated)}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLivePaused((prev) => !prev)}
            >
              {livePaused ? (
                <>
                  <Play size={14} weight="fill" aria-hidden="true" />
                  <span>Tiếp tục</span>
                </>
              ) : (
                <>
                  <Pause size={14} weight="fill" aria-hidden="true" />
                  <span>Tạm dừng</span>
                </>
              )}
            </Button>
            <Button variant="outline" size="sm" onClick={loadData}>
              <ArrowsClockwise size={15} aria-hidden="true" />
              <span>Làm mới</span>
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Độ trễ trung vị (P50)"
          value={
            telemetry.length
              ? formatLatency(telemetry[telemetry.length - 1].latencyP50)
              : "—"
          }
          delta="Mục tiêu < 600ms"
          trend="up"
          icon={<Gauge size={20} weight="duotone" />}
        />
        <StatCard
          title="Lưu lượng đỉnh"
          value="242 req/phút"
          delta="Gemini 2.5 Pro + Flash"
          icon={<Cpu size={20} weight="duotone" />}
        />
        <StatCard
          title="Tỷ lệ lỗi &amp; Rate Limit"
          value="0.6%"
          delta="Auto fallback hoạt động"
          trend="neutral"
          icon={<Warning size={20} weight="duotone" />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Độ trễ phản hồi AI (P50 vs P95)</CardTitle>
          <CardDescription>
            Theo dõi biến động thời gian phản hồi giữa các khung giờ trong ngày.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-72 w-full rounded-lg" />
          ) : (
            <AILatencyChart data={telemetry} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Nhật ký Request AI</CardTitle>
            <CardDescription>Chi tiết model, token tiêu thụ và chi phí ước tính</CardDescription>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-48" aria-label="Lọc nhật ký AI">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả trạng thái</SelectItem>
              <SelectItem value="success">Thành công</SelectItem>
              <SelectItem value="fallback">Fallback</SelectItem>
              <SelectItem value="rate_limited">Giới hạn tốc độ</SelectItem>
              <SelectItem value="error">Lỗi</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent className="p-0 sm:p-2">
          {loading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Request ID</TableHead>
                  <TableHead>Tính năng</TableHead>
                  <TableHead>Model</TableHead>
                  <TableHead className="text-right">Độ trễ</TableHead>
                  <TableHead className="text-right">Tokens (In/Out)</TableHead>
                  <TableHead className="text-right">Chi phí</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="font-mono text-xs">{log.requestId}</TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-foreground">{log.feature}</p>
                        <p className="text-xs text-muted-foreground">{log.userEmail}</p>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{log.model}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {formatLatency(log.latencyMs)}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {formatNumber(log.promptTokens)} / {formatNumber(log.completionTokens)}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      ${log.estimatedCostUSD.toFixed(4)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={log.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
