import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/component/ui/card";
import type { RevenuePoint } from "@/types/dashboard";
import { formatNumber } from "@/utils/format";

interface RevenueStackedChartProps {
  data: RevenuePoint[];
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    payload: RevenuePoint;
  }>;
}

function RevenueTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  const total = row.premium + row.pro + row.upgradeFee;

  return (
    <div className="min-w-48 rounded-lg bg-slate-900 px-3.5 py-2.5 text-xs text-slate-50 shadow-lg ring-1 ring-white/10">
      <p className="mb-1.5 font-semibold tabular-nums">
        {label} · {formatNumber(total)} đ
      </p>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="h-2 w-2 rounded-full bg-[#2563EB]" aria-hidden="true" />
            Premium
          </span>
          <span className="font-medium tabular-nums">
            {formatNumber(row.premium)} đ
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="h-2 w-2 rounded-full bg-[#93C5FD]" aria-hidden="true" />
            Pro
          </span>
          <span className="font-medium tabular-nums">
            {formatNumber(row.pro)} đ
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="h-2 w-2 rounded-full bg-[#1E3A8A]" aria-hidden="true" />
            Nâng cấp
          </span>
          <span className="font-medium tabular-nums">
            {formatNumber(row.upgradeFee)} đ
          </span>
        </div>
      </div>
    </div>
  );
}

export function RevenueStackedChart({ data }: RevenueStackedChartProps) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-[17px] font-semibold sm:text-lg">
          Doanh thu đã xác nhận theo ngày
        </CardTitle>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" aria-hidden="true" />
            Premium
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#93C5FD]" aria-hidden="true" />
            Pro
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1E3A8A]" aria-hidden="true" />
            Phí nâng cấp
          </span>
        </div>
      </CardHeader>

      <CardContent>
        {data.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
            Chưa có dữ liệu doanh thu trong kỳ này.
          </div>
        ) : (
          <div className="min-w-0">
            <div
              className="h-56 w-full min-w-0 sm:h-60"
              role="img"
              aria-label="Biểu đồ cột chồng doanh thu đã xác nhận tách theo Premium, Pro và Phí nâng cấp"
            >
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--color-border)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    interval="preserveStartEnd"
                    minTickGap={10}
                    tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v: number) =>
                      v === 0 ? "0" : (v / 1_000_000).toFixed(1)
                    }
                    tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<RevenueTooltip />}
                    allowEscapeViewBox={{ x: false, y: false }}
                    wrapperStyle={{ maxWidth: "calc(100vw - 2rem)", pointerEvents: "none" }}
                    cursor={{ fill: "var(--color-muted)", opacity: 0.45 }}
                  />
                  <Bar dataKey="premium" stackId="rev" fill="#2563EB" maxBarSize={36} />
                  <Bar dataKey="pro" stackId="rev" fill="#93C5FD" maxBarSize={36} />
                  <Bar
                    dataKey="upgradeFee"
                    stackId="rev"
                    fill="#1E3A8A"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Đơn vị: triệu đ</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
