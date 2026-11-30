import { usePageWriteAccess } from "@/hooks/usePageWriteAccess";
import * as React from "react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartLineUp,
  MagnifyingGlass,
  Play,
  WarningCircle,
} from "@phosphor-icons/react";
import { EmptyState } from "@/component/shared/EmptyState";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { Card, CardContent } from "@/component/ui/card";
import { Input } from "@/component/ui/input";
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
import { MetricHelp, type MetricHelpContent } from "@/routes/ai/eval/components/MetricHelp";
import { cn } from "@/lib/utils";
import {
  compareQuestionRank,
  computeGroupRecallAt5,
  EVAL_QUESTION_GROUPS,
} from "@/mocks/aiEval";
import { EvalQuestionDrawer } from "@/routes/ai/eval/components/EvalQuestionDrawer";
import { RunEvalModal } from "@/routes/ai/eval/components/RunEvalModal";
import { aiEvalService } from "@/services/aiEvalService";
import type {
  EvalQuestion,
  EvalQuestionGroup,
  EvalQuestionTab,
  EvalRun,
  EvalSearchMethod,
} from "@/types/aiEval";
import { formatNumber } from "@/utils/format";

const PAGE_SIZE = 8;

function formatMetricScore(val: number): string {
  return val.toFixed(2).replace(".", ",");
}

function formatMetricDelta(delta: number): string {
  const sign = delta > 0 ? "+" : delta < 0 ? "-" : "";
  return `${sign}${Math.abs(delta).toFixed(2).replace(".", ",")}`;
}

function getHeatmapTone(score: number): string {
  if (score >= 0.88) return "bg-primary text-primary-foreground";
  if (score >= 0.78) return "bg-primary/80 text-primary-foreground";
  if (score >= 0.65) return "bg-primary/45 text-foreground";
  return "bg-primary/20 text-foreground";
}

const METRIC_TOOLTIPS = {
  recallAt5: {
    title: "Recall@5 — Mức bao phủ kết quả liên quan",
    description: "Với mỗi câu hỏi, lấy số đáp án kỳ vọng xuất hiện trong Top 5 chia cho tổng đáp án kỳ vọng, rồi lấy trung bình trên các câu có nhãn. Ví dụ: tìm được 2 trong 4 đáp án → 0,5. Fixture hiện tại có một đáp án kỳ vọng mỗi câu có nhãn.",
    direction: "Càng gần 1 càng tốt",
  },
  hitAt1: {
    title: "Hit@1 — Kết quả đúng ngay đầu tiên",
    description: "Tỷ lệ câu hỏi có kết quả ở hạng 1 thuộc tập đáp án kỳ vọng. Ví dụ: 8 trong 10 câu có kết quả đầu tiên đúng → 0,8.",
    direction: "Càng gần 1 càng tốt",
  },
  mrr: {
    title: "MRR — Mean Reciprocal Rank",
    description: "Trung bình nghịch đảo thứ hạng kết quả đúng đầu tiên trong Top 10. Hạng 1 được 1,0; hạng 2 được 0,5; hạng 4 được 0,25. Không có trong Top 10 được 0.",
    direction: "Càng gần 1 càng tốt",
  },
  ndcgAt10: {
    title: "nDCG@10 — Chất lượng thứ tự kết quả",
    description: "Đánh giá kết quả liên quan trong Top 10, ưu tiên kết quả đúng ở vị trí cao, rồi chuẩn hóa theo thứ tự lý tưởng. Fixture dùng nhãn liên quan đúng/sai; 1 là thứ tự lý tưởng.",
    direction: "Càng gần 1 càng tốt",
  },
  latencyP50: {
    title: "Latency p50 — Thời gian phản hồi trung vị",
    description: "Trung vị thời gian phản hồi của các câu hỏi trong lần chạy, tính bằng ms. Khoảng một nửa số câu có thời gian phản hồi không lớn hơn giá trị này. Đây không phải thời gian trung bình.",
    direction: "Càng thấp càng nhanh · tăng ms nghĩa là chậm hơn",
  },
} satisfies Record<string, MetricHelpContent>;

export default function AIEvalPage() {
  const canWrite = usePageWriteAccess("/admin/ai/eval");
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [questions, setQuestions] = React.useState<EvalQuestion[]>([]);
  const [runs, setRuns] = React.useState<EvalRun[]>([]);

  const [run1Id, setRun1Id] = React.useState<string>("eval-v1");
  const [run2Id, setRun2Id] = React.useState<string>("eval-v2");

  // Table Filters
  const [activeTab, setActiveTab] = React.useState<EvalQuestionTab>("all");
  const [groupFilter, setGroupFilter] = React.useState<
    "all" | EvalQuestionGroup
  >("all");
  const [searchInput, setSearchInput] = React.useState("");
  const [page, setPage] = React.useState(1);

  // Drawer & Run Modal
  const [selectedQuestion, setSelectedQuestion] =
    React.useState<EvalQuestion | null>(null);
  const [runModalOpen, setRunModalOpen] = React.useState(false);
  const [runningEval, setRunningEval] = React.useState(false);

  const loadEvalData = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await aiEvalService.getEvalData("normal");
      setQuestions(data.questions);
      setRuns(data.runs);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Không thể tải dữ liệu đánh giá AI."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    aiEvalService
      .getEvalData("normal")
      .then((data) => {
        if (!active) return;
        setQuestions(data.questions);
        setRuns(data.runs);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Không thể tải dữ liệu đánh giá AI."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const run1 = React.useMemo(
    () => runs.find((r) => r.id === run1Id) ?? runs[0] ?? null,
    [runs, run1Id]
  );
  const run2 = React.useMemo(
    () => runs.find((r) => r.id === run2Id) ?? runs[1] ?? runs[0] ?? null,
    [runs, run2Id]
  );

  const isCompatible = Boolean(
    run1 &&
      run2 &&
      run1.datasetVersion === run2.datasetVersion &&
      run1.evalRuleVersion === run2.evalRuleVersion
  );

  // Per-question comparison rows
  const questionRows = React.useMemo(() => {
    if (!run1 || !run2) return [];
    return questions.map((q) => {
      const res1 = run1.resultsByQuestionId[q.id];
      const res2 = run2.resultsByQuestionId[q.id];
      const rank1 = res1?.bestRelevantRank ?? null;
      const rank2 = res2?.bestRelevantRank ?? null;
      const hasExpected = q.expectedItems.length > 0;
      const failedV2 = hasExpected && (rank2 === null || rank2 > 5);
      const delta = hasExpected
        ? compareQuestionRank(rank1, rank2)
        : "unchanged";
      return {
        question: q,
        rank1,
        rank2,
        hasExpected,
        failedV2,
        delta,
      };
    });
  }, [questions, run1, run2]);

  // Overlapping tab counts (never summed as total)
  const tabCounts = React.useMemo(() => {
    let failedV2 = 0;
    let improved = 0;
    let regressed = 0;
    for (const row of questionRows) {
      if (row.failedV2) failedV2 += 1;
      if (isCompatible) {
        if (row.delta === "improved") improved += 1;
        else if (row.delta === "regressed") regressed += 1;
      }
    }
    return {
      all: questionRows.length,
      failed_v2: failedV2,
      improved,
      regressed,
    };
  }, [questionRows, isCompatible]);

  const filteredRows = React.useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    return questionRows.filter((row) => {
      if (activeTab === "failed_v2" && !row.failedV2) return false;
      if (activeTab === "improved" && (!isCompatible || row.delta !== "improved")) {
        return false;
      }
      if (activeTab === "regressed" && (!isCompatible || row.delta !== "regressed")) {
        return false;
      }
      if (groupFilter !== "all" && row.question.group !== groupFilter) {
        return false;
      }
      if (q) {
        const expectedNames = row.question.expectedItems
          .map((i) => i.name)
          .join(" ");
        const hay = `${row.question.query} ${expectedNames}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [questionRows, activeTab, isCompatible, groupFilter, searchInput]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, safePage]);

  // Quality bar chart data (0-1 scale ONLY; no latency mixed in)
  const barChartData = React.useMemo(() => {
    if (!run1 || !run2) return [];
    return [
      {
        metric: "Recall@5",
        v1: run1.metrics.recallAt5,
        v2: run2.metrics.recallAt5,
      },
      { metric: "Hit@1", v1: run1.metrics.hitAt1, v2: run2.metrics.hitAt1 },
      { metric: "MRR", v1: run1.metrics.mrr, v2: run2.metrics.mrr },
      {
        metric: "nDCG@10",
        v1: run1.metrics.ndcgAt10,
        v2: run2.metrics.ndcgAt10,
      },
    ];
  }, [run1, run2]);

  // Heatmap per group
  const heatmapRows = React.useMemo(() => {
    if (!run1 || !run2) return [];
    const rows = EVAL_QUESTION_GROUPS.map((group) => {
      const g1 = computeGroupRecallAt5(questions, run1, group);
      const g2 = computeGroupRecallAt5(questions, run2, group);
      return {
        group,
        count: g1.count,
        v1: g1.recallAt5,
        v2: g2.recallAt5,
      };
    });
    const minScore = Math.min(...rows.flatMap((r) => [r.v1, r.v2]));
    return rows.map((r) => ({
      ...r,
      v1Lowest: r.v1 === minScore,
      v2Lowest: r.v2 === minScore,
    }));
  }, [questions, run1, run2]);

  const handleRunNewEval = async (params: {
    label?: string;
    method: EvalSearchMethod;
    datasetVersion: string;
  }) => {
    if (!canWrite || runningEval) return;
    setRunningEval(true);
    try {
      const created = await aiEvalService.runNewEvaluation(params);
      setRuns((prev) => [...prev, created]);
      setRun2Id(created.id);
      toast.success(`Đã hoàn tất lần đánh giá mô phỏng "${created.label}".`);
    } finally {
      setRunningEval(false);
    }
  };

  const renderMetricCard = (params: {
    label: string;
    tooltip: MetricHelpContent;
    v1Value: number;
    v2Value: number;
  }) => {
    const delta = Number((params.v2Value - params.v1Value).toFixed(2));
    return (
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <span>{params.label}</span>
            <MetricHelp label={params.label} content={params.tooltip} />
          </div>

          <p className="mt-1.5 text-[28px] font-semibold leading-tight text-foreground tabular-nums">
            {formatMetricScore(params.v2Value)}
          </p>

          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs tabular-nums">
            <span className="text-muted-foreground">
              V1 {formatMetricScore(params.v1Value)}
            </span>
            {isCompatible ? (
              <span
                className={cn(
                  "font-semibold",
                  delta > 0
                    ? "text-success"
                    : delta < 0
                    ? "text-destructive"
                    : "text-muted-foreground"
                )}
              >
                {delta > 0 ? "▲ " : delta < 0 ? "▼ " : ""}
                {formatMetricDelta(delta)}
              </span>
            ) : (
              <span className="text-muted-foreground">Khác bộ câu hỏi</span>
            )}
          </p>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-w-0 space-y-5">
      {!canWrite && <p role="status" className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">Chế độ chỉ xem: anh có thể tra cứu và lọc dữ liệu; thao tác cập nhật không khả dụng với vai trò này.</p>}
      {/* Header & Run Selectors */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="space-y-1">
          <h1 className="text-[28px] font-semibold leading-[1.3] text-foreground">
            Đánh giá chất lượng AI
          </h1>
          <p className="text-sm text-muted-foreground tabular-nums">
            <span>Bộ {formatNumber(questions.length)} câu hỏi chuẩn</span>
            <span className="mx-1.5">·</span>
            <span className="font-medium text-primary">Dữ liệu mẫu</span>
            {run2 && run2.metrics.excludedNoExpectedCount > 0 ? (
              <>
                <span className="mx-1.5">·</span>
                <span>
                  Loại {run2.metrics.excludedNoExpectedCount} câu chưa gắn nhãn kỳ vọng khỏi mẫu tính điểm
                </span>
              </>
            ) : null}
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={run1?.id ?? ""}
              onValueChange={(v) => {
                setRun1Id(v);
                setPage(1);
              }}
              disabled={loading || runs.length === 0}
            >
              <SelectTrigger
                aria-label="Chọn lần chạy V1"
                className="w-full sm:w-[230px]"
              >
                <SelectValue placeholder="Chọn V1" />
              </SelectTrigger>
              <SelectContent>
                {runs.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.label} ({r.datasetVersion})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <span className="text-xs font-medium text-muted-foreground">vs</span>

            <Select
              value={run2?.id ?? ""}
              onValueChange={(v) => {
                setRun2Id(v);
                setPage(1);
              }}
              disabled={loading || runs.length === 0}
            >
              <SelectTrigger
                aria-label="Chọn lần chạy V2"
                className="w-full sm:w-[230px]"
              >
                <SelectValue placeholder="Chọn V2" />
              </SelectTrigger>
              <SelectContent>
                {runs.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.label} ({r.datasetVersion})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            type="button"
            disabled={loading || runningEval || !canWrite}
            onClick={() => { if (canWrite) setRunModalOpen(true); }}
            className="min-h-10 self-start sm:self-auto"
          >
            <Play size={15} weight="fill" aria-hidden="true" />
            <span>Chạy đánh giá mới</span>
          </Button>
        </div>
      </div>

      {/* Incompatible dataset / eval rule warning */}
      {!loading && run1 && run2 && !isCompatible ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-foreground"
        >
          <WarningCircle
            size={18}
            weight="fill"
            className="mt-0.5 shrink-0 text-warning"
            aria-hidden="true"
          />
          <p>
            Hai lần chạy dùng bộ câu hỏi hoặc quy tắc đánh giá khác nhau (
            <strong>{run1.datasetVersion}</strong> vs{" "}
            <strong>{run2.datasetVersion}</strong>) — không so sánh trực tiếp hơn/kém.
          </p>
        </div>
      ) : null}

      {/* Main States */}
      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-xl" />
        </div>
      ) : loadError ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title="Không thể tải dữ liệu đánh giá AI"
              description={loadError}
              icon={<WarningCircle size={24} className="text-destructive" />}
              actionLabel="Thử lại"
              onAction={() => void loadEvalData()}
            />
          </CardContent>
        </Card>
      ) : !run1 || !run2 || questions.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title="Chưa có lần chạy đánh giá nào"
              description="Khởi chạy lần đánh giá mô phỏng đầu tiên để xem chỉ số chất lượng tìm kiếm."
              icon={<ChartLineUp size={24} />}
              actionLabel="Chạy đánh giá mới"
              onAction={canWrite ? () => setRunModalOpen(true) : undefined}
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* 5 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {renderMetricCard({
              label: "Recall@5",
              tooltip: METRIC_TOOLTIPS.recallAt5,
              v1Value: run1.metrics.recallAt5,
              v2Value: run2.metrics.recallAt5,
            })}
            {renderMetricCard({
              label: "Hit@1",
              tooltip: METRIC_TOOLTIPS.hitAt1,
              v1Value: run1.metrics.hitAt1,
              v2Value: run2.metrics.hitAt1,
            })}
            {renderMetricCard({
              label: "MRR",
              tooltip: METRIC_TOOLTIPS.mrr,
              v1Value: run1.metrics.mrr,
              v2Value: run2.metrics.mrr,
            })}
            {renderMetricCard({
              label: "nDCG@10",
              tooltip: METRIC_TOOLTIPS.ndcgAt10,
              v1Value: run1.metrics.ndcgAt10,
              v2Value: run2.metrics.ndcgAt10,
            })}

            {/* Latency p50 Card (lower is better!) */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <span>Latency p50</span>
                  <MetricHelp label="Latency p50" content={METRIC_TOOLTIPS.latencyP50} />
                </div>

                <p className="mt-1.5 text-[28px] font-semibold leading-tight text-foreground tabular-nums">
                  {run2.metrics.latencyP50Ms} ms
                </p>

                {(() => {
                  const latDelta =
                    run2.metrics.latencyP50Ms - run1.metrics.latencyP50Ms;
                  return (
                    <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs tabular-nums">
                      <span className="text-muted-foreground">
                        V1 {run1.metrics.latencyP50Ms} ms
                      </span>
                      {latDelta > 0 ? (
                        <span className="font-semibold text-warning">
                          +{latDelta} ms chậm hơn
                        </span>
                      ) : latDelta < 0 ? (
                        <span className="font-semibold text-success">
                          {latDelta} ms nhanh hơn
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Không đổi</span>
                      )}
                    </p>
                  );
                })()}
              </CardContent>
            </Card>
          </div>

          {/* 2-Col Charts: Quality Bar Chart + Group Recall@5 Heatmap */}
          <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Card>
              <CardContent className="p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[17px] font-semibold text-foreground">
                      So sánh metric V1 / V2{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        thang 0–1
                      </span>
                    </h2>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-primary/35" />
                      <span>V1 ({run1.method})</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
                      <span>V2 ({run2.method})</span>
                    </span>
                  </div>
                </div>

                <div className="h-64 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <BarChart
                      data={barChartData}
                      margin={{ top: 24, right: 8, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                      <YAxis
                        domain={[0, 1]}
                        ticks={[0, 0.5, 1]}
                        tickFormatter={(v: number) =>
                          v.toFixed(1).replace(".", ",")
                        }
                        tick={{ fontSize: 12 }}
                      />
                      <RechartsTooltip
                        allowEscapeViewBox={{ x: false, y: false }}
                        wrapperStyle={{ maxWidth: "calc(100vw - 2rem)" }}
                        formatter={(val) =>
                          typeof val === "number"
                            ? formatMetricScore(val)
                            : String(val)
                        }
                      />
                      <Bar
                        dataKey="v1"
                        name={`V1 (${run1.method})`}
                        fill="var(--color-primary)"
                        fillOpacity={0.35}
                        radius={[4, 4, 0, 0]}
                      >
                        <LabelList position="top" formatter={(value: unknown) => typeof value === "number" ? formatMetricScore(value) : String(value)} className="fill-muted-foreground text-[11px] tabular-nums" />
                      </Bar>
                      <Bar
                        dataKey="v2"
                        name={`V2 (${run2.method})`}
                        fill="var(--color-primary)"
                        radius={[4, 4, 0, 0]}
                      >
                        <LabelList position="top" formatter={(value: unknown) => typeof value === "number" ? formatMetricScore(value) : String(value)} className="fill-muted-foreground text-[11px] tabular-nums" />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[17px] font-semibold text-foreground">
                    Recall@5 theo nhóm câu hỏi{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      V1 → V2
                    </span>
                  </h2>
                </div>

                <div className="space-y-2">
                  <div className="grid grid-cols-[minmax(0,1fr)_72px_72px] items-center gap-2 text-xs font-medium text-muted-foreground">
                    <span>Nhóm</span>
                    <span className="text-center">V1</span>
                    <span className="text-center">V2</span>
                  </div>

                  {heatmapRows.map((row) => (
                    <div
                      key={row.group}
                      className="grid grid-cols-[minmax(0,1fr)_72px_72px] items-center gap-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {row.group}
                        </p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {row.count} câu
                        </p>
                      </div>

                      <div
                        className={cn(
                          "flex h-9 items-center justify-center rounded-lg text-xs font-semibold tabular-nums",
                          getHeatmapTone(row.v1),
                          row.v1Lowest && "ring-2 ring-warning"
                        )}
                      >
                        {formatMetricScore(row.v1)}
                        {row.v1Lowest ? (
                          <span className="sr-only"> (Thấp nhất)</span>
                        ) : null}
                      </div>

                      <div
                        className={cn(
                          "flex h-9 items-center justify-center rounded-lg text-xs font-semibold tabular-nums",
                          getHeatmapTone(row.v2),
                          row.v2Lowest && "ring-2 ring-warning"
                        )}
                      >
                        {formatMetricScore(row.v2)}
                        {row.v2Lowest ? (
                          <span className="sr-only"> (Thấp nhất)</span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Heatmap Legend */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <span>0</span>
                    <div className="h-2 w-28 rounded-full bg-gradient-to-r from-primary/20 via-primary/60 to-primary" />
                    <span>1</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded border-2 border-warning" />
                    <span>Thấp nhất</span>
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Question Table Card */}
          <Card className="overflow-hidden">
            {/* Tabs + Filters */}
            <div className="flex flex-col gap-3 border-b border-border p-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <div
                  role="tablist"
                  aria-label="Lọc kết quả câu hỏi"
                  className="flex flex-wrap items-center gap-4"
                >
                  {(
                    [
                      { key: "all", label: "Tất cả", count: tabCounts.all },
                      {
                        key: "failed_v2",
                        label: "Thất bại ở V2",
                        count: tabCounts.failed_v2,
                      },
                      {
                        key: "improved",
                        label: "Tốt lên",
                        count: tabCounts.improved,
                      },
                      {
                        key: "regressed",
                        label: "Kém đi",
                        count: tabCounts.regressed,
                      },
                    ] as const
                  ).map((tab) => {
                    const active = activeTab === tab.key;
                    const disabledTab =
                      !isCompatible &&
                      (tab.key === "improved" || tab.key === "regressed");
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        disabled={disabledTab}
                        onClick={() => {
                          setActiveTab(tab.key);
                          setPage(1);
                        }}
                        className={cn(
                          "inline-flex cursor-pointer items-center gap-1.5 border-b-2 pb-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45",
                          active
                            ? "border-primary font-semibold text-primary"
                            : "border-transparent text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <span>{tab.label}</span>
                        <span className="rounded bg-muted px-1.5 py-0.5 text-xs tabular-nums text-foreground">
                          {formatNumber(tab.count)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Ghi chú: Các nhóm tab có thể giao nhau (ví dụ vừa Thất bại ở V2 vừa Kém đi), không cộng thành tổng.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative sm:w-56">
                  <MagnifyingGlass
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    aria-label="Tìm câu hỏi đánh giá"
                    value={searchInput}
                    onChange={(e) => {
                      setSearchInput(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Tìm câu hỏi, kỳ vọng..."
                    className="h-9 pl-8 text-xs"
                  />
                </div>

                <Select
                  value={groupFilter}
                  onValueChange={(v) => {
                    setGroupFilter(v as "all" | EvalQuestionGroup);
                    setPage(1);
                  }}
                >
                  <SelectTrigger
                    aria-label="Lọc nhóm câu hỏi"
                    className="h-9 w-full text-xs sm:w-[190px]"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Nhóm: Tất cả nhóm</SelectItem>
                    {EVAL_QUESTION_GROUPS.map((g) => (
                      <SelectItem key={g} value={g}>
                        {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {filteredRows.length === 0 ? (
              <CardContent className="p-6">
                <EmptyState
                  title="Không có câu hỏi nào khớp bộ lọc"
                  description="Thử chuyển sang tab Tất cả hoặc xóa bộ lọc nhóm/từ khóa."
                  actionLabel="Về tab Tất cả"
                  onAction={() => {
                    setActiveTab("all");
                    setGroupFilter("all");
                    setSearchInput("");
                    setPage(1);
                  }}
                />
              </CardContent>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Câu hỏi</TableHead>
                        <TableHead>Nhóm</TableHead>
                        <TableHead>Kỳ vọng</TableHead>
                        <TableHead className="text-right">Hạng V1</TableHead>
                        <TableHead className="text-right">Hạng V2</TableHead>
                        <TableHead>Kết quả</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedRows.map((row) => (
                        <TableRow
                          key={row.question.id}
                          className="cursor-pointer hover:bg-muted/40"
                          onClick={() => setSelectedQuestion(row.question)}
                        >
                          <TableCell className="max-w-[260px]">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedQuestion(row.question);
                              }}
                              className="cursor-pointer text-left text-sm font-medium text-foreground hover:text-primary hover:underline"
                            >
                              “{row.question.query}”
                            </button>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                            {row.question.group}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-xs text-foreground">
                            {row.hasExpected
                              ? row.question.expectedItems
                                  .map((i) => i.name)
                                  .join(", ")
                              : "Chưa gắn nhãn"}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-right text-xs tabular-nums">
                            {!row.hasExpected
                              ? "—"
                              : row.rank1 === null
                              ? "Không có trong Top 10"
                              : row.rank1}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-right text-xs tabular-nums">
                            {!row.hasExpected
                              ? "—"
                              : row.rank2 === null
                              ? "Không có trong Top 10"
                              : row.rank2}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {!row.hasExpected ? (
                              <Badge variant="secondary">Loại khỏi mẫu</Badge>
                            ) : row.failedV2 ? (
                              <Badge variant="destructive">• Thất bại</Badge>
                            ) : (
                              <Badge variant="success">• Đạt</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:px-5">
                  <span className="tabular-nums">
                    Hiển thị {(safePage - 1) * PAGE_SIZE + 1}–
                    {Math.min(safePage * PAGE_SIZE, filteredRows.length)} trên{" "}
                    {filteredRows.length}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      disabled={safePage <= 1}
                      aria-label="Trang trước"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      ‹
                    </Button>
                    {Array.from({ length: totalPages }).map((_, i) => {
                      const pageNum = i + 1;
                      return (
                        <Button
                          key={pageNum}
                          type="button"
                          variant={pageNum === safePage ? "default" : "ghost"}
                          size="sm"
                          className="h-7 w-7 p-0 tabular-nums"
                          aria-label={`Trang ${pageNum}`}
                          aria-current={pageNum === safePage ? "page" : undefined}
                          onClick={() => setPage(pageNum)}
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      disabled={safePage >= totalPages}
                      aria-label="Trang sau"
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                    >
                      ›
                    </Button>
                  </div>
                </div>
              </>
            )}
          </Card>
        </>
      )}

      {/* Question Detail Drawer */}
      <EvalQuestionDrawer
        canReview={canWrite}
        question={selectedQuestion}
        run1={run1}
        run2={run2}
        isCompatible={isCompatible}
        onClose={() => setSelectedQuestion(null)}
      />

      {/* Run New Eval Modal */}
      <RunEvalModal
        open={runModalOpen && canWrite}
        onOpenChange={setRunModalOpen}
        isRunning={runningEval}
        onRunEval={handleRunNewEval}
      />
    </div>
  );
}
