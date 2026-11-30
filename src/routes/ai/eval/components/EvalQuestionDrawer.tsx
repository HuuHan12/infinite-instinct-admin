import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useNavigate } from "react-router-dom";
import { aiEvalService } from "@/services/aiEvalService";
import { CheckCircle, X } from "@phosphor-icons/react";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { cn } from "@/lib/utils";
import { compareQuestionRank } from "@/mocks/aiEval";
import type { EvalQuestion, EvalRun } from "@/types/aiEval";

interface EvalQuestionDrawerProps {
  question: EvalQuestion | null;
  canReview?: boolean;
  run1: EvalRun | null;
  run2: EvalRun | null;
  isCompatible: boolean;
  onClose: () => void;
}

function formatRankLabel(rank: number | null): string {
  return rank === null ? "Không có trong Top 10" : `Hạng ${rank}`;
}

export function EvalQuestionDrawer({
  canReview = true,
  question,
  run1,
  run2,
  isCompatible,
  onClose,
}: EvalQuestionDrawerProps) {
  const closeBtnRef = React.useRef<HTMLButtonElement>(null);
  const returnFocus = React.useRef<HTMLElement | null>(null);
  const navigate = useNavigate();
  const [, refresh] = React.useReducer((n: number) => n + 1, 0);

  if (!question || !run1 || !run2) return null;

  const res1 = run1.resultsByQuestionId[question.id];
  const res2 = run2.resultsByQuestionId[question.id];
  const rank1 = res1?.bestRelevantRank ?? null;
  const rank2 = res2?.bestRelevantRank ?? null;
  const hasExpected = question.expectedItems.length > 0;
  const isSuccessV2 = hasExpected && rank2 !== null && rank2 <= 5;
  const delta = compareQuestionRank(rank1, rank2);

  const reviewed = aiEvalService.isReviewed(question.id, run1, run2);

  return (
    <DialogPrimitive.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px]" />
    <DialogPrimitive.Content
      onOpenAutoFocus={(event) => { event.preventDefault(); returnFocus.current = document.activeElement as HTMLElement; closeBtnRef.current?.focus(); }}
      onCloseAutoFocus={(event) => { event.preventDefault(); returnFocus.current?.focus(); }}
      aria-describedby={undefined}
      className="fixed inset-y-0 right-0 z-50 flex h-dvh w-full flex-col border-l border-border bg-card text-card-foreground shadow-2xl sm:w-[620px] sm:max-w-full"
      role="dialog"
      aria-modal="true"
      aria-label={`Chi tiết câu hỏi đánh giá ${question.query}`}
    >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">{question.group} / {question.id}</span>
              {!hasExpected ? (
                <Badge variant="secondary">Không có kết quả kỳ vọng</Badge>
              ) : isSuccessV2 ? (
                <Badge variant="success">• Đạt ở V2 (Top 5)</Badge>
              ) : (
                <Badge variant="destructive">• Thất bại ở V2</Badge>
              )}
            </div>
            <DialogPrimitive.Title className="text-base font-semibold text-foreground">
              “{question.query}”
            </DialogPrimitive.Title>
          </div>

          <Button
            ref={closeBtnRef}
            type="button"
            variant="ghost"
            size="icon"
            className="h-10 w-10 shrink-0"
            aria-label="Đóng chi tiết câu hỏi"
            onClick={onClose}
          >
            <X size={19} aria-hidden="true" />
          </Button>
        </div>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {/* Expected & Summary */}
          <div className="space-y-2.5 rounded-xl border border-border bg-muted/20 p-4 text-sm">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Tập kết quả liên quan kỳ vọng
              </p>
              {hasExpected ? (
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {question.expectedItems.map((item) => (
                    <li key={item.id}>
                      <Badge variant="default">{item.name}</Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">
                  Câu hỏi này chưa có nhãn kết quả kỳ vọng nên được loại khỏi mẫu số khi tính Recall@5, Hit@1, MRR và nDCG@10.
                </p>
              )}
            </div>

            {hasExpected ? (
              <div className="border-t border-border pt-2.5 text-xs leading-relaxed text-muted-foreground">
                <p>
                  <strong className="text-foreground">Giải thích kết quả:</strong>{" "}
                  Ở {run1.method} ({run1.createdAtLabel}):{" "}
                  <strong className="text-foreground">{formatRankLabel(rank1)}</strong>; ở{" "}
                  {run2.method} ({run2.createdAtLabel}):{" "}
                  <strong className="text-foreground">{formatRankLabel(rank2)}</strong>.{" "}
                  {isCompatible
                    ? delta === "improved"
                      ? "Thứ hạng kết quả liên quan được cải thiện ở lần chạy 2."
                      : delta === "regressed"
                      ? "Thứ hạng kết quả liên quan bị tụt ở lần chạy 2."
                      : "Thứ hạng giữ nguyên giữa hai lần chạy."
                    : "Hai lần chạy dùng bộ câu hỏi khác nhau nên không kết luận hơn/kém."}
                </p>
              </div>
            ) : null}
          </div>

          {/* Ranked Lists V1 & V2 */}
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            {[
              { title: `V1 · Top 5 · ${run1.method}`, res: res1 },
              { title: `V2 · Top 5 · ${run2.method}`, res: res2 },
            ].map(({ title, res }) => (
              <div
                key={title}
                className="min-w-0 overflow-hidden rounded-xl border border-border"
              >
                <div className="flex items-center justify-between border-b border-border bg-muted/30 px-3.5 py-2 text-xs font-semibold text-foreground">
                  <span>{title}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {res ? `${res.latencyMs} ms` : "—"}
                  </span>
                </div>
                <ol className="divide-y divide-border">
                  {(res?.topResults ?? []).slice(0, 5).map((doc) => (
                    <li
                      key={doc.id}
                      className={cn(
                        "flex items-center justify-between gap-2 px-3 py-2 text-xs",
                        doc.isRelevant && "bg-success/5"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span className="w-4 shrink-0 font-medium text-muted-foreground tabular-nums">
                          {doc.rank}
                        </span>
                        <span
                          className={cn(
                            "min-w-0 break-words",
                            doc.isRelevant
                              ? "font-semibold text-success"
                              : "text-foreground"
                          )}
                        >
                          {doc.name}
                        </span>
                        {doc.isRelevant ? (
                          <CheckCircle
                            size={13}
                            weight="fill"
                            className="shrink-0 text-success"
                            aria-label="Kết quả kỳ vọng"
                          />
                        ) : null}
                      </span>
                      <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                        {doc.score.toFixed(2).replace(".", ",")}
                      </span>
                    </li>
                  ))}
                </ol>
                {hasExpected && res && !res.topResults.slice(0, 5).some((doc) => doc.isRelevant) && <p className="border-t border-border p-3 text-xs text-destructive">Không có kết quả đúng trong Top 5</p>}
                {!res && <p className="p-3 text-xs text-muted-foreground">Không có kết quả cho câu hỏi này.</p>}
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Điểm thuộc từng phương pháp, không phải độ chính xác % và không so sánh trực tiếp giữa các phương pháp.</p>
          <section className="space-y-2 rounded-xl border border-warning/30 bg-warning/5 p-4 text-xs leading-relaxed">
            <h3 className="font-semibold text-warning">Nhận định · ghi chú mẫu</h3>
            <p><strong>Quan sát:</strong> V1: {formatRankLabel(rank1)}; V2: {formatRankLabel(rank2)}. {hasExpected ? (isSuccessV2 ? "V2 có kết quả kỳ vọng trong Top 5." : "V2 chưa có kết quả kỳ vọng trong Top 5.") : "Chưa có nhãn kỳ vọng để kết luận."}</p>
            <p><strong>Giả thuyết:</strong> Với truy vấn có ràng buộc, cần kiểm tra bộ lọc trước khi xếp hạng. Dữ liệu mẫu chưa chứng minh nguyên nhân từ mô hình.</p>
          </section>
          <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-4 text-xs">
            <span className="text-muted-foreground">Thời gian phản hồi từng câu</span>
            <span className="tabular-nums">V1 {res1 ? `${res1.latencyMs} ms` : "—"} · V2 {res2 ? `${res2.latencyMs} ms` : "—"}</span>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">Tìm thử chỉ điền cấu hình, chờ anh bấm tìm. Chỉ mục hiện tại có thể khác lần đánh giá lịch sử. Trạng thái đã xem chỉ giữ trong phiên ứng dụng, mất khi tải lại.</p>
        </div>
        <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border bg-card p-4">
          <Button variant="outline" disabled={reviewed || !canReview} onClick={() => { aiEvalService.markReviewed(question.id, run1, run2); refresh(); }}>{reviewed ? "Đã xem" : "Đánh dấu đã xem"}</Button>
          <Button onClick={() => { const params = new URLSearchParams({ query: question.query, scope: question.group === "Lưu trú" ? "hotels" : "places", topK: "5", from: "eval" }); navigate(`/admin/ai/index?${params}`); }}>Mở trong Tìm thử</Button>
        </footer>
    </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
