export type EvalSearchMethod = "FULLTEXT" | "VECTOR" | "HYBRID";

export type EvalQuestionGroup =
  | "Địa điểm theo tên"
  | "Ẩm thực"
  | "Lưu trú"
  | "Gợi ý theo sở thích"
  | "Điều kiện thời gian";

export interface EvalRankedDoc {
  id: string;
  name: string;
  rank: number;
  score: number;
  isRelevant: boolean;
}

export interface EvalQuestion {
  id: string;
  query: string;
  group: EvalQuestionGroup;
  expectedItems: Array<{ id: string; name: string }>;
}

export interface EvalRunQuestionResult {
  questionId: string;
  topResults: EvalRankedDoc[];
  /** Best rank of an expected item within Top 10; `null` if not found in Top 10. */
  bestRelevantRank: number | null;
  recallAt5: number | null;
  hitAt1: number | null;
  mrr: number | null;
  ndcgAt10: number | null;
  latencyMs: number;
}

export interface EvalRunMetrics {
  evaluableCount: number;
  excludedNoExpectedCount: number;
  recallAt5: number;
  hitAt1: number;
  mrr: number;
  ndcgAt10: number;
  latencyP50Ms: number;
}

export interface EvalRun {
  id: string;
  label: string;
  createdAtLabel: string;
  method: EvalSearchMethod;
  datasetVersion: string;
  evalRuleVersion: string;
  resultsByQuestionId: Record<string, EvalRunQuestionResult>;
  metrics: EvalRunMetrics;
}

export type EvalComparisonDelta = "improved" | "regressed" | "unchanged";

export type EvalQuestionTab = "all" | "failed_v2" | "improved" | "regressed";

export type AIEvalScenario = "normal" | "empty" | "error";
