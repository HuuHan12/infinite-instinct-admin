import {
  buildEvalRun,
  INITIAL_EVAL_QUESTIONS,
  INITIAL_EVAL_RUNS,
} from "@/mocks/aiEval";
import type {
  AIEvalScenario,
  EvalQuestion,
  EvalRun,
  EvalSearchMethod,
} from "@/types/aiEval";

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));

let runsStore: EvalRun[] = INITIAL_EVAL_RUNS.map((r) => ({ ...r }));
let runSeq = INITIAL_EVAL_RUNS.length;
let evalInFlight = false;

const reviewedQuestions = new Set<string>();
function reviewKey(questionId: string, run1: EvalRun, run2: EvalRun) {
  return JSON.stringify([questionId, run1.id, run2.id, run1.datasetVersion, run2.datasetVersion, run1.evalRuleVersion, run2.evalRuleVersion]);
}

export const aiEvalService = {
  isReviewed(questionId: string, run1: EvalRun, run2: EvalRun) {
    return reviewedQuestions.has(reviewKey(questionId, run1, run2));
  },
  markReviewed(questionId: string, run1: EvalRun, run2: EvalRun) {
    reviewedQuestions.add(reviewKey(questionId, run1, run2));
  },
  async getEvalData(scenario: AIEvalScenario = "normal"): Promise<{
    questions: EvalQuestion[];
    runs: EvalRun[];
  }> {
    await delay(170);

    if (scenario === "error") {
      throw new Error(
        "Không thể tải dữ liệu đánh giá AI (lỗi mô phỏng). Vui lòng thử lại."
      );
    }

    if (scenario === "empty") {
      return {
        questions: [],
        runs: [],
      };
    }

    return {
      questions: INITIAL_EVAL_QUESTIONS.map((q) => ({
        ...q,
        expectedItems: [...q.expectedItems],
      })),
      runs: runsStore.map((r) => ({ ...r })),
    };
  },

  async runNewEvaluation(params: {
    label?: string;
    method: EvalSearchMethod;
    datasetVersion: string;
    simulateError?: boolean;
  }): Promise<EvalRun> {
    if (evalInFlight) {
      throw new Error("Đang có lần chạy đánh giá mô phỏng khác. Vui lòng chờ.");
    }

    evalInFlight = true;
    try {
      await delay(280);

      if (params.simulateError) {
        throw new Error(
          "Không thể hoàn tất chạy đánh giá mô phỏng. Lịch sử các lần chạy trước vẫn được giữ nguyên."
        );
      }

      runSeq += 1;
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const min = String(now.getMinutes()).padStart(2, "0");
      const dateStr = `30/11/2026 ${hh}:${min}`;
      const customLabel =
        params.label?.trim() ||
        `V${runSeq} · ${dateStr} (${params.method})`;

      const newRun = buildEvalRun({
        id: `eval-v${runSeq}`,
        label: customLabel,
        createdAtLabel: dateStr,
        method: params.method,
        datasetVersion: params.datasetVersion,
        evalRuleVersion: "rule-v1",
        questions: INITIAL_EVAL_QUESTIONS,
        rankResolver: (q, idx) => {
          if (params.method === "FULLTEXT") {
            return idx % 3 === 0 ? 6 : 2;
          }
          if (params.method === "VECTOR") {
            return idx % 4 === 0 ? 4 : 1;
          }
          // HYBRID
          if (q.group === "Điều kiện thời gian" && idx % 4 === 0) return 6;
          return 1;
        },
        latencyResolver: (_q, idx) => {
          const base =
            params.method === "FULLTEXT"
              ? 42
              : params.method === "VECTOR"
              ? 114
              : 148;
          return base + (idx % 5) * 4;
        },
      });

      runsStore = [...runsStore, newRun];
      return { ...newRun };
    } finally {
      evalInFlight = false;
    }
  },

  resetMockStore() {
    reviewedQuestions.clear();
    runsStore = INITIAL_EVAL_RUNS.map((r) => ({ ...r }));
    runSeq = INITIAL_EVAL_RUNS.length;
    evalInFlight = false;
  },
};
