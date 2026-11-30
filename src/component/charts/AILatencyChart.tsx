import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AITelemetryPoint } from "@/types";

export function AILatencyChart({ data }: { data: AITelemetryPoint[] }) {
  return (
    <div
      className="h-72 w-full"
      role="img"
      aria-label="Biểu đồ độ trễ phản hồi AI P50 và P95 trong ngày"
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
          <XAxis
            dataKey="time"
            tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            unit="ms"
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
          <Line
            type="monotone"
            dataKey="latencyP50"
            name="Độ trễ P50 (ms)"
            stroke="var(--color-primary)"
            strokeWidth={2.2}
            dot={{ r: 3 }}
          />
          <Line
            type="monotone"
            dataKey="latencyP95"
            name="Độ trễ P95 (ms)"
            stroke="var(--color-brand-warm)"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
