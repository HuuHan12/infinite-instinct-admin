export type LogJson = string | number | boolean | null | LogJson[] | { [key: string]: LogJson };
export type AILogKind = "tools" | "trips";
export type AILogOutcome = "OK" | "FORBIDDEN" | "ERROR";
export type AILogScenario = "normal" | "empty" | "error";
export interface AIActivityLog {
  id: string;
  kind: AILogKind;
  requestId: string;
  createdAt: string;
  userId: string;
  userLabel: string;
  tool: string;
  status: AILogOutcome;
  durationMs: number;
  errorCode: string | null;
  message: string;
  tripId: string | null;
  destination: string | null;
  fallback: string;
  inputSummary: string;
  plan: "FREE" | "PREMIUM" | "PRO";
  sessionId: string;
  attempt: number;
  maxAttempts: number;
  provider: string;
  httpStatus: number;
  parameters: LogJson;
  response: LogJson;
  requestSummary: string;
  failedStep: string | null;
}
export interface AILogFilters {
  kind: AILogKind;
  query: string;
  hours: number;
  userId: string;
  tool: string;
  statuses: AILogOutcome[];
}
