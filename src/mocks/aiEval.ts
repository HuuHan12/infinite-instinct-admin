import type {
  EvalComparisonDelta,
  EvalQuestion,
  EvalQuestionGroup,
  EvalRankedDoc,
  EvalRun,
  EvalRunMetrics,
  EvalRunQuestionResult,
  EvalSearchMethod,
} from "@/types/aiEval";

export const EVAL_QUESTION_GROUPS: EvalQuestionGroup[] = [
  "Địa điểm theo tên",
  "Ẩm thực",
  "Lưu trú",
  "Gợi ý theo sở thích",
  "Điều kiện thời gian",
];

function makeQuestionsForGroup(
  group: EvalQuestionGroup,
  prefix: string,
  entries: Array<{ query: string; expectedName: string }>
): EvalQuestion[] {
  return entries.map((entry, idx) => ({
    id: `${prefix}-${idx + 1}`,
    query: entry.query,
    group,
    expectedItems: entry.expectedName
      ? [{ id: `doc-${prefix}-${idx + 1}`, name: entry.expectedName }]
      : [],
  }));
}

export const INITIAL_EVAL_QUESTIONS: EvalQuestion[] = [
  // 8 questions: Địa điểm theo tên
  ...makeQuestionsForGroup("Địa điểm theo tên", "q-name", [
    { query: "Chợ Bến Thành Quận 1", expectedName: "Chợ Bến Thành" },
    { query: "Hồ Hoàn Kiếm Hà Nội", expectedName: "Hồ Hoàn Kiếm" },
    { query: "Phố cổ Hội An Quảng Nam", expectedName: "Phố cổ Hội An" },
    { query: "Cáp treo Bà Nà Hills", expectedName: "Bà Nà Hills" },
    { query: "Vịnh Hạ Long Quảng Ninh", expectedName: "Vịnh Hạ Long" },
    { query: "Tháp Bà Ponagar Nha Trang", expectedName: "Tháp Bà Ponagar" },
    { query: "Động Phong Nha Kẻ Bàng", expectedName: "Động Phong Nha" },
    { query: "Đại Nội Cố đô Huế", expectedName: "Cố đô Huế — Đại Nội" },
  ]),
  // 9 questions: Ẩm thực
  ...makeQuestionsForGroup("Ẩm thực", "q-food", [
    { query: "Bún chả Hương Liên Hà Nội", expectedName: "Bún chả Hương Liên" },
    { query: "Cà phê trứng Giảng phố cổ", expectedName: "Cà phê Giảng" },
    { query: "Bánh mì Phượng Hội An", expectedName: "Bánh mì Phượng Hội An" },
    { query: "Chợ đêm Đà Lạt ăn vặt", expectedName: "Chợ đêm Đà Lạt" },
    { query: "Quán cà phê view hồ Tuyền Lâm", expectedName: "The Wilder-nest Hồ Tuyền Lâm" },
    { query: "Hải sản tươi chợ đêm Phú Quốc", expectedName: "Chợ đêm Phú Quốc" },
    { query: "Mì Quảng ngon trung tâm Đà Nẵng", expectedName: "Mì Quảng Bà Mua" },
    { query: "Bún bò Huế gia truyền buổi sáng", expectedName: "Bún bò Bà Tuyết" },
    { query: "Cao lầu Hội An gần sông Hoài", expectedName: "Cao lầu Thanh Hội An" },
  ]),
  // 8 questions: Lưu trú
  ...makeQuestionsForGroup("Lưu trú", "q-stay", [
    { query: "Homestay gần chợ Bắc Hà dưới 500k", expectedName: "Bắc Hà Homestay" },
    { query: "Khách sạn gần phố đi bộ Nguyễn Huệ", expectedName: "Khách sạn Rex Sài Gòn" },
    { query: "Boutique hotel gần Hồ Gươm", expectedName: "Hanoi La Siesta Central" },
    { query: "Resort ven sông Hoài Hội An", expectedName: "Little Riverside Hội An" },
    { query: "Villa Pháp cổ yên tĩnh Đà Lạt", expectedName: "Ana Mandara Villas Dalat" },
    { query: "Khách sạn view biển Mỹ Khê", expectedName: "Mường Thanh Luxury Đà Nẵng" },
    { query: "Khách sạn trung tâm Sa Pa view núi", expectedName: "Sapa Horizon Hotel" },
    { query: "Resort bãi Khem Phú Quốc", expectedName: "JW Marriott Phu Quoc" },
  ]),
  // 8 questions: Gợi ý theo sở thích
  ...makeQuestionsForGroup("Gợi ý theo sở thích", "q-pref", [
    { query: "Quán cà phê yên tĩnh đọc sách Đà Lạt", expectedName: "Cà phê Hồ Xuân Hương" },
    { query: "Địa điểm chụp ảnh hoàng hôn Mũi Né", expectedName: "Mũi Né" },
    { query: "Làng nghề gốm truyền thống gần Hội An", expectedName: "Làng gốm Thanh Hà" },
    { query: "Du lịch sinh thái rừng tràm Long An", expectedName: "Làng nổi Tân Lập" },
    { query: "Bãi biển cát trắng nước trong Phú Quốc", expectedName: "Bãi Sao Phú Quốc" },
    { query: "Điểm ngắm mây sáng sớm Sa Pa", expectedName: "Đỉnh Fansipan" },
    { query: "Chợ nổi miền Tây buổi sáng sớm", expectedName: "Chợ nổi Cái Răng" },
    { query: "Câu hỏi mẫu chưa gắn nhãn kỳ vọng", expectedName: "" }, // excluded from quality denominator
  ]),
  // 7 questions: Điều kiện thời gian
  ...makeQuestionsForGroup("Điều kiện thời gian", "q-time", [
    { query: "Quán phở mở cửa sau 22h ở Hà Nội", expectedName: "Phở Thìn Bờ Hồ" },
    { query: "Điểm tham quan mở cửa từ 5h sáng Cần Thơ", expectedName: "Chợ nổi Cái Răng" },
    { query: "Quán cà phê mở xuyên đêm TP.HCM", expectedName: "Thức Coffee Quận 1" },
    { query: "Bảo tàng mở cửa cuối tuần Quận 3", expectedName: "Bảo tàng Chứng tích Chiến tranh" },
    { query: "Chợ đêm hoạt động sau 21h Đà Lạt", expectedName: "Chợ đêm Đà Lạt" },
    { query: "Phố đi bộ cuối tuần Hà Nội", expectedName: "Hồ Hoàn Kiếm" },
    { query: "Điểm ngắm đèn lồng Hội An 19h", expectedName: "Phố cổ Hội An" },
  ]),
];

const DISTRACTOR_DOCS = [
  "Quảng trường Lâm Viên",
  "Nhà thờ Con Gà",
  "Cầu Rồng Đà Nẵng",
  "Bến Nhà Rồng",
  "Chùa Một Cột",
  "Hồ Tây Hà Nội",
  "Công viên Tao Đàn",
  "Cầu Vàng Bà Nà",
  "Đồi chè Cầu Đất",
  "Bãi Dài Cam Ranh",
];

function computeNdcgAt10(topResults: EvalRankedDoc[], expectedCount: number): number {
  if (expectedCount === 0) return 0;
  let dcg = 0;
  for (const doc of topResults.slice(0, 10)) {
    if (doc.isRelevant) {
      dcg += 1 / Math.log2(doc.rank + 1);
    }
  }
  let idcg = 0;
  const idealHits = Math.min(expectedCount, 10);
  for (let r = 1; r <= idealHits; r++) {
    idcg += 1 / Math.log2(r + 1);
  }
  return idcg === 0 ? 0 : dcg / idcg;
}

function buildQuestionResult(
  question: EvalQuestion,
  targetRank: number | null,
  latencyMs: number
): EvalRunQuestionResult {
  const expected = question.expectedItems[0];
  const topResults: EvalRankedDoc[] = [];

  let distractorIdx = 0;
  for (let rank = 1; rank <= 10; rank++) {
    if (expected && targetRank === rank) {
      topResults.push({
        id: expected.id,
        name: expected.name,
        rank,
        score: Number((0.96 - rank * 0.04).toFixed(2)),
        isRelevant: true,
      });
    } else {
      const name = DISTRACTOR_DOCS[(distractorIdx + rank) % DISTRACTOR_DOCS.length];
      distractorIdx += 1;
      topResults.push({
        id: `dist-${question.id}-${rank}`,
        name,
        rank,
        score: Number((0.94 - rank * 0.045).toFixed(2)),
        isRelevant: false,
      });
    }
  }

  if (question.expectedItems.length === 0) {
    return {
      questionId: question.id,
      topResults,
      bestRelevantRank: null,
      recallAt5: null,
      hitAt1: null,
      mrr: null,
      ndcgAt10: null,
      latencyMs,
    };
  }

  const bestRank = targetRank !== null && targetRank <= 10 ? targetRank : null;
  const recallAt5 = bestRank !== null && bestRank <= 5 ? 1 : 0;
  const hitAt1 = bestRank === 1 ? 1 : 0;
  const mrr = bestRank !== null ? 1 / bestRank : 0;
  const ndcgAt10 = computeNdcgAt10(topResults, question.expectedItems.length);

  return {
    questionId: question.id,
    topResults,
    bestRelevantRank: bestRank,
    recallAt5,
    hitAt1,
    mrr,
    ndcgAt10,
    latencyMs,
  };
}

function computeRunMetrics(
  questions: EvalQuestion[],
  resultsByQuestionId: Record<string, EvalRunQuestionResult>
): EvalRunMetrics {
  let evaluableCount = 0;
  let excludedNoExpectedCount = 0;
  let recallSum = 0;
  let hit1Sum = 0;
  let mrrSum = 0;
  let ndcgSum = 0;
  const latencies: number[] = [];

  for (const q of questions) {
    const res = resultsByQuestionId[q.id];
    if (!res) continue;
    latencies.push(res.latencyMs);

    if (
      q.expectedItems.length === 0 ||
      res.recallAt5 === null ||
      res.hitAt1 === null ||
      res.mrr === null ||
      res.ndcgAt10 === null
    ) {
      excludedNoExpectedCount += 1;
      continue;
    }

    evaluableCount += 1;
    recallSum += res.recallAt5;
    hit1Sum += res.hitAt1;
    mrrSum += res.mrr;
    ndcgSum += res.ndcgAt10;
  }

  latencies.sort((a, b) => a - b);
  const mid = Math.floor(latencies.length / 2);
  const latencyP50Ms =
    latencies.length === 0
      ? 0
      : latencies.length % 2 === 1
      ? latencies[mid]
      : Math.round((latencies[mid - 1] + latencies[mid]) / 2);

  const denom = Math.max(1, evaluableCount);
  return {
    evaluableCount,
    excludedNoExpectedCount,
    recallAt5: Number((recallSum / denom).toFixed(2)),
    hitAt1: Number((hit1Sum / denom).toFixed(2)),
    mrr: Number((mrrSum / denom).toFixed(2)),
    ndcgAt10: Number((ndcgSum / denom).toFixed(2)),
    latencyP50Ms,
  };
}

export function buildEvalRun(params: {
  id: string;
  label: string;
  createdAtLabel: string;
  method: EvalSearchMethod;
  datasetVersion: string;
  evalRuleVersion: string;
  questions: EvalQuestion[];
  rankResolver: (q: EvalQuestion, idx: number) => number | null;
  latencyResolver: (q: EvalQuestion, idx: number) => number;
}): EvalRun {
  const resultsByQuestionId: Record<string, EvalRunQuestionResult> = {};
  params.questions.forEach((q, idx) => {
    resultsByQuestionId[q.id] = buildQuestionResult(
      q,
      params.rankResolver(q, idx),
      params.latencyResolver(q, idx)
    );
  });

  return {
    id: params.id,
    label: params.label,
    createdAtLabel: params.createdAtLabel,
    method: params.method,
    datasetVersion: params.datasetVersion,
    evalRuleVersion: params.evalRuleVersion,
    resultsByQuestionId,
    metrics: computeRunMetrics(params.questions, resultsByQuestionId),
  };
}

export function compareQuestionRank(
  rank1: number | null,
  rank2: number | null
): EvalComparisonDelta {
  if (rank1 === null && rank2 === null) return "unchanged";
  if (rank1 === null && rank2 !== null) return "improved";
  if (rank1 !== null && rank2 === null) return "regressed";
  if (rank2! < rank1!) return "improved";
  if (rank2! > rank1!) return "regressed";
  return "unchanged";
}

export function computeGroupRecallAt5(
  questions: EvalQuestion[],
  run: EvalRun,
  group: EvalQuestionGroup
): { count: number; evaluableCount: number; recallAt5: number } {
  const inGroup = questions.filter((q) => q.group === group);
  let evaluableCount = 0;
  let recallSum = 0;
  for (const q of inGroup) {
    const res = run.resultsByQuestionId[q.id];
    if (res && res.recallAt5 !== null) {
      evaluableCount += 1;
      recallSum += res.recallAt5;
    }
  }
  return {
    count: inGroup.length,
    evaluableCount,
    recallAt5:
      evaluableCount === 0 ? 0 : Number((recallSum / evaluableCount).toFixed(2)),
  };
}

export const INITIAL_EVAL_RUNS: EvalRun[] = [
  buildEvalRun({
    id: "eval-v1",
    label: "V1 · 15/11/2026 (FULLTEXT)",
    createdAtLabel: "15/11/2026",
    method: "FULLTEXT",
    datasetVersion: "v1.0",
    evalRuleVersion: "rule-v1",
    questions: INITIAL_EVAL_QUESTIONS,
    rankResolver: (q, idx) => {
      if (q.id === "q-time-1") return 4;
      if (q.id === "q-stay-1") return 7;
      if (q.group === "Địa điểm theo tên") return idx === 7 ? 3 : 1;
      if (q.group === "Ẩm thực") return idx % 3 === 0 ? 6 : 1;
      if (q.group === "Lưu trú") return idx % 4 === 0 ? 8 : 2;
      if (q.group === "Gợi ý theo sở thích") return idx % 3 === 0 ? null : 2;
      return idx % 2 === 0 ? 6 : 3;
    },
    latencyResolver: (_q, idx) => 136 + (idx % 5) * 5,
  }),
  buildEvalRun({
    id: "eval-v2",
    label: "V2 · 29/11/2026 (HYBRID)",
    createdAtLabel: "29/11/2026",
    method: "HYBRID",
    datasetVersion: "v1.0",
    evalRuleVersion: "rule-v1",
    questions: INITIAL_EVAL_QUESTIONS,
    rankResolver: (q, idx) => {
      if (q.id === "q-time-1") return null; // regressed & failed in V2
      if (q.id === "q-stay-1") return 9; // regressed & failed in V2
      if (q.group === "Địa điểm theo tên") return 1;
      if (q.group === "Ẩm thực") return idx % 5 === 0 ? 7 : 1;
      if (q.group === "Lưu trú") return idx % 6 === 0 ? 6 : 1;
      if (q.group === "Gợi ý theo sở thích") return idx % 4 === 0 ? 8 : 1;
      return idx % 3 === 0 ? 6 : 2;
    },
    latencyResolver: (_q, idx) => 158 + (idx % 5) * 5,
  }),
  buildEvalRun({
    id: "eval-v3-set2",
    label: "V3 · 30/11/2026 (VECTOR · Bộ v2.0)",
    createdAtLabel: "30/11/2026",
    method: "VECTOR",
    datasetVersion: "v2.0",
    evalRuleVersion: "rule-v1",
    questions: INITIAL_EVAL_QUESTIONS,
    rankResolver: (_q, idx) => (idx % 4 === 0 ? 3 : 1),
    latencyResolver: (_q, idx) => 112 + (idx % 4) * 6,
  }),
];
