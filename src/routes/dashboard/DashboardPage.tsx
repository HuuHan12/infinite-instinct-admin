import * as React from "react";
import { ArrowsClockwise, WarningCircle } from "@phosphor-icons/react";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { Card, CardContent } from "@/component/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/component/ui/select";
import { Skeleton } from "@/component/ui/skeleton";
import { cn } from "@/lib/utils";
import { ActionQueueCard } from "@/routes/dashboard/components/ActionQueueCard";
import { AdminActivityCard } from "@/routes/dashboard/components/AdminActivityCard";
import { LatestReportsTable } from "@/routes/dashboard/components/LatestReportsTable";
import { RevenueStackedChart } from "@/routes/dashboard/components/RevenueStackedChart";
import { SystemHealthCard } from "@/routes/dashboard/components/SystemHealthCard";
import { TripsLineChart } from "@/routes/dashboard/components/TripsLineChart";
import { dashboardService } from "@/services/dashboardService";
import type {
  DashboardPeriod,
  DashboardScenario,
  DashboardSnapshot,
} from "@/types/dashboard";
import { formatNumber } from "@/utils/format";

const PERIOD_OPTIONS: Array<{ value: DashboardPeriod; label: string }> = [
  { value: "today", label: "Hôm nay" },
  { value: "7d", label: "7 ngày" },
  { value: "30d", label: "30 ngày" },
];

function formatTimeHHMM(date: Date): string {
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export default function DashboardPage() {
  const [period, setPeriod] = React.useState<DashboardPeriod>("7d");
  const [scenario, setScenario] = React.useState<DashboardScenario>("normal");
  const [snapshot, setSnapshot] = React.useState<DashboardSnapshot | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [updatedTime, setUpdatedTime] = React.useState("19:05");
  const inFlightRef = React.useRef(false);

  const fetchSnapshot = React.useCallback(
    async (
      targetPeriod: DashboardPeriod,
      targetScenario: DashboardScenario,
      isManualRefresh = false
    ) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      setErrorMsg(null);
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await dashboardService.getSnapshot(targetPeriod, targetScenario);
        setSnapshot(res);
        setUpdatedTime(formatTimeHHMM(new Date()));
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Đã xảy ra lỗi khi tải dữ liệu tổng quan."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
        inFlightRef.current = false;
      }
    },
    []
  );

  React.useEffect(() => {
    let active = true;
    inFlightRef.current = true;

    dashboardService
      .getSnapshot(period, scenario)
      .then((res) => {
        if (!active) return;
        setSnapshot(res);
        setErrorMsg(null);
        setUpdatedTime(formatTimeHHMM(new Date()));
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error ? err.message : "Đã xảy ra lỗi khi tải dữ liệu tổng quan."
        );
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
        inFlightRef.current = false;
      });

    return () => {
      active = false;
    };
  }, [period, scenario]);

  const handlePeriodChange = (nextPeriod: DashboardPeriod) => {
    if (nextPeriod === period || loading || refreshing) return;
    setLoading(true);
    setErrorMsg(null);
    setPeriod(nextPeriod);
  };

  const handleScenarioChange = (nextScenario: DashboardScenario) => {
    if (nextScenario === scenario) return;
    setLoading(true);
    setErrorMsg(null);
    setScenario(nextScenario);
  };

  const handleRefresh = () => {
    if (loading || refreshing) return;
    fetchSnapshot(period, scenario, true);
  };

  return (
    <div className="space-y-5">
      {/* Page Header & Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[28px] font-semibold leading-[1.3] text-foreground">
              Tổng quan hệ thống
            </h1>
            <Badge variant="warning" className="rounded-md font-medium">
              Dữ liệu mẫu
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground tabular-nums">
            {snapshot?.dateRangeLabel ?? "24/11–30/11/2026"} · Cập nhật {updatedTime}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented Period Selector */}
          <div
            role="group"
            aria-label="Chọn kỳ thống kê"
            className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-1"
          >
            {PERIOD_OPTIONS.map((opt) => {
              const active = period === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  disabled={loading || refreshing}
                  onClick={() => handlePeriodChange(opt.value)}
                  className={cn(
                    "min-h-9 cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm",
                    active
                      ? "bg-card font-semibold text-primary shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <Button
            type="button"
            size="sm"
            onClick={handleRefresh}
            disabled={loading || refreshing}
            className="h-9 px-3.5"
          >
            <ArrowsClockwise
              size={15}
              className={cn(refreshing && "animate-spin")}
              aria-hidden="true"
            />
            <span>{refreshing ? "Đang tải..." : "Làm mới"}</span>
          </Button>

          {/* Mock Scenario Switcher for QA / Demo */}
          <Select
            value={scenario}
            onValueChange={(v) => handleScenarioChange(v as DashboardScenario)}
          >
            <SelectTrigger
              className="h-9 w-36 text-xs"
              aria-label="Chọn kịch bản dữ liệu mẫu"
            >
              <SelectValue placeholder="Kịch bản" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="normal">Dữ liệu chuẩn</SelectItem>
              <SelectItem value="empty">Kịch bản trống</SelectItem>
              <SelectItem value="error">Kịch bản lỗi</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Error State */}
      {errorMsg ? (
        <Card role="alert" className="border-destructive/50">
          <CardContent className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <WarningCircle
                size={22}
                weight="fill"
                className="mt-0.5 shrink-0 text-destructive"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Không thể tải dữ liệu tổng quan
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">{errorMsg}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleScenarioChange("normal")}
              >
                Về dữ liệu chuẩn
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => fetchSnapshot(period, scenario, true)}
              >
                Thử lại
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="space-y-5" aria-busy="true" aria-label="Đang tải dữ liệu tổng quan">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-12">
            <Skeleton className="h-80 rounded-xl lg:col-span-8" />
            <Skeleton className="h-80 rounded-xl lg:col-span-4" />
          </div>
          <div className="grid gap-5 lg:grid-cols-12">
            <Skeleton className="h-72 rounded-xl lg:col-span-8" />
            <Skeleton className="h-72 rounded-xl lg:col-span-4" />
          </div>
        </div>
      ) : snapshot && !errorMsg ? (
        <>
          {/* 4 KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-sm font-medium text-muted-foreground">
                  Tổng người dùng
                </p>
                <p className="mt-2 text-[28px] font-semibold leading-tight text-foreground tabular-nums sm:text-[30px]">
                  {formatNumber(snapshot.kpis.totalUsers)}
                </p>
                <p className="mt-2 text-xs font-medium text-success tabular-nums">
                  +{formatNumber(snapshot.kpis.newUsersInPeriod)} mới trong kỳ
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-sm font-medium text-muted-foreground">
                  Chuyến đi trong kỳ
                </p>
                <p className="mt-2 text-[28px] font-semibold leading-tight text-foreground tabular-nums sm:text-[30px]">
                  {formatNumber(snapshot.kpis.tripsInPeriod)}
                </p>
                <p className="mt-2 text-xs font-medium text-success tabular-nums">
                  +{snapshot.kpis.tripsDeltaPercent}% {snapshot.kpis.tripsComparisonLabel}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-sm font-medium text-muted-foreground">
                  Doanh thu đã xác nhận
                </p>
                <p className="mt-2 whitespace-nowrap text-[24px] font-semibold leading-tight text-foreground tabular-nums sm:text-[26px] xl:text-[28px]">
                  {formatNumber(snapshot.kpis.confirmedRevenueVND)} đ
                </p>
                <p className="mt-2 text-xs font-medium text-success tabular-nums">
                  +{snapshot.kpis.revenueDeltaPercent}%{" "}
                  <span className="font-normal text-muted-foreground">
                    · gồm phí nâng cấp
                  </span>
                </p>
              </CardContent>
            </Card>

            <Card className="border-red-200 dark:border-red-900/70">
              <CardContent className="p-5">
                <p className="text-sm font-medium text-muted-foreground">
                  Báo cáo chờ xử lý
                </p>
                <p className="mt-2 text-[28px] font-semibold leading-tight text-destructive tabular-nums sm:text-[30px]">
                  {formatNumber(snapshot.kpis.pendingReports)}
                </p>
                <p className="mt-2 text-xs font-medium text-destructive tabular-nums">
                  {snapshot.kpis.overdueReports48h} quá 48 giờ
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Middle Row: Revenue Stacked Bar + Action Queue */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <RevenueStackedChart data={snapshot.revenueSeries} />
            </div>
            <div className="min-w-0 lg:col-span-4">
              <ActionQueueCard items={snapshot.actionQueue} />
            </div>
          </div>

          {/* Bottom Row 1: Trips Line Chart + System Health */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <TripsLineChart data={snapshot.tripsSeries} />
            </div>
            <div className="min-w-0 lg:col-span-4">
              <SystemHealthCard items={snapshot.systemHealth} />
            </div>
          </div>

          {/* Bottom Row 2: 5 Latest Reports + Recent Admin Activity */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <LatestReportsTable reports={snapshot.latestReports} />
            </div>
            <div className="min-w-0 lg:col-span-5">
              <AdminActivityCard activities={snapshot.recentActivities} />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
