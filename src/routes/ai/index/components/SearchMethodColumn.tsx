import { Info, WarningCircle } from "@phosphor-icons/react";
import { EmptyState } from "@/component/shared/EmptyState";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { Card, CardContent, CardHeader } from "@/component/ui/card";
import { Skeleton } from "@/component/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/component/ui/tooltip";
import { cn } from "@/lib/utils";
import type {
  MethodSearchResult,
  SearchMethod,
  SearchResultItem,
} from "@/types/aiIndex";

interface SearchMethodColumnProps {
  method: SearchMethod;
  result?: MethodSearchResult;
  loading: boolean;
  intersectionIds: Set<string>;
  onSelectItem: (item: SearchResultItem) => void;
  onRetryMethod: (method: SearchMethod) => void;
}

const METHOD_META: Record<
  SearchMethod,
  { title: string; description: string; highlight?: boolean }
> = {
  fulltext: {
    title: "FULLTEXT",
    description:
      "Tìm kiếm khớp từ khóa (BM25/tsvector). Điểm phản ánh mức độ khớp từ khóa nội bộ, không so sánh trực tiếp với Vector/Hybrid.",
  },
  vector: {
    title: "VECTOR",
    description:
      "Tìm kiếm ngữ nghĩa qua embedding pgvector (cosine similarity). Điểm phản ánh độ tương đồng ngữ nghĩa nội bộ.",
  },
  hybrid: {
    title: "HYBRID",
    description:
      "Kết hợp Fulltext + Vector (Reciprocal Rank Fusion / trọng số). Điểm phản ánh xếp hạng tổng hợp nội bộ, không phải % chính xác.",
    highlight: true,
  },
};

function formatScore(score: number): string {
  return score.toFixed(2).replace(".", ",");
}

export function SearchMethodColumn({
  method,
  result,
  loading,
  intersectionIds,
  onSelectItem,
  onRetryMethod,
}: SearchMethodColumnProps) {
  const meta = METHOD_META[method];

  return (
    <Card className="flex h-full min-w-0 flex-col">
      <CardHeader className="border-b border-border pb-3 pt-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <h3
              className={cn(
                "text-sm font-semibold tracking-wide",
                meta.highlight ? "text-primary" : "text-foreground"
              )}
            >
              {meta.title}
            </h3>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label={`Giải thích phương pháp ${meta.title}`}
                  className="inline-flex h-6 w-6 cursor-help items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Info size={14} aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs text-xs leading-relaxed">
                {meta.description}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        <p className="text-xs text-muted-foreground tabular-nums">
          {loading
            ? "Đang tìm kiếm mô phỏng..."
            : result?.error
            ? "Lỗi truy vấn"
            : `${result?.latencyMs ?? 0} ms (mẫu) · ${result?.items.length ?? 0} kết quả`}
        </p>
      </CardHeader>

      <CardContent className="flex-1 p-3 sm:p-4">
        {loading ? (
          <div className="space-y-3" aria-busy="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-lg" />
            ))}
          </div>
        ) : result?.error ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-destructive/40 bg-[var(--color-destructive-soft)]/40 px-4 py-8 text-center">
            <WarningCircle size={24} weight="fill" className="text-destructive" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                Lỗi ở phương pháp {meta.title}
              </p>
              <p className="text-xs text-muted-foreground">{result.error}</p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onRetryMethod(method)}
            >
              Thử lại {meta.title}
            </Button>
          </div>
        ) : !result || result.items.length === 0 ? (
          <EmptyState
            title="Không có kết quả"
            description={`Không tìm thấy bản ghi phù hợp với phương pháp ${meta.title}.`}
          />
        ) : (
          <ul className="divide-y divide-border">
            {result.items.map((item) => {
              const inAllThree = intersectionIds.has(item.id);
              const barPercent = Math.max(4, Math.min(100, Math.round(item.score * 100)));

              return (
                <li key={item.id} className="py-3 first:pt-1 last:pb-1">
                  <button
                    type="button"
                    onClick={() => onSelectItem(item)}
                    className="group block w-full cursor-pointer rounded-lg p-1.5 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-baseline gap-2.5">
                        <span className="w-4 shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
                          {item.rank}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground group-hover:text-primary group-hover:underline">
                            {item.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.location}
                          </p>
                        </div>
                      </div>
                      <span
                        className="shrink-0 text-sm font-semibold text-foreground tabular-nums"
                        title="Điểm xếp hạng nội bộ của phương pháp (thang mô phỏng 0–1)"
                      >
                        {formatScore(item.score)}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-6">
                      <Badge variant="outline" className="px-2 py-0 text-[11px]">
                        {item.entityType === "Khách sạn" ? "Khách sạn" : item.category}
                      </Badge>
                      {inAllThree ? (
                        <Badge variant="success" className="px-2 py-0 text-[11px]">
                          Có ở cả 3 phương pháp
                        </Badge>
                      ) : null}
                    </div>

                    {/* Visual relative score bar (raw score kept above; bar normalized 0..1) */}
                    <div className="mt-2 pl-6">
                      <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${barPercent}%` }}
                        />
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
