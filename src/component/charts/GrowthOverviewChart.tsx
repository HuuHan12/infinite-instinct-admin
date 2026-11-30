import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TimeSeriesPoint } from "@/types";

interface GrowthOverviewChartProps {
  data: TimeSeriesPoint[];
}

export function GrowthOverviewChart({ data }: GrowthOverviewChartProps) {
  return (
    <div
      className="h-72 w-full"
      role="img"
      aria-label="Biểu đồ tăng trưởng người dùng hoạt động và lịch trình AI tạo mới theo tháng"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="colorTrips" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.28} />
              <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-brand-warm)" stopOpacity={0.24} />
              <stop offset="95%" stopColor="var(--color-brand-warm)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--color-popover)",
              borderColor: "var(--color-border)",
              borderRadius: "0.75rem",
              color: "var(--color-popover-foreground)",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Area
            type="monotone"
            dataKey="aiTrips"
            name="Lịch trình AI"
            stroke="var(--color-primary)"
            strokeWidth={2.2}
            fillOpacity={1}
            fill="url(#colorTrips)"
          />
          <Area
            type="monotone"
            dataKey="users"
            name="Người dùng hoạt động"
            stroke="var(--color-brand-warm)"
            strokeWidth={2}
            strokeDasharray="5 4"
            fillOpacity={1}
            fill="url(#colorUsers)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
