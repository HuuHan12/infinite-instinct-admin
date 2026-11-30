import type { LogJson } from "@/types/aiLogs";

export const REDACTED = "[ĐÃ CHE]";
const sensitiveKey = /^(apikey|token|accesstoken|refreshtoken|authorization|password|secret|cookie|email|phone|phonenumber)$/i;

// Used at the mock service boundary; the UI never receives the original value.
export function redactLogJson(value: LogJson): { value: LogJson; count: number } {
  if (Array.isArray(value)) {
    const children = value.map(redactLogJson);
    return { value: children.map((child) => child.value), count: children.reduce((n, child) => n + child.count, 0) };
  }
  if (value !== null && typeof value === "object") {
    let count = 0;
    const entries = Object.entries(value).map(([key, child]) => {
      if (sensitiveKey.test(key.replace(/[^a-z0-9]/gi, ""))) {
        count += 1;
        return [key, REDACTED];
      }
      const redacted = redactLogJson(child);
      count += redacted.count;
      return [key, redacted.value];
    });
    return { value: Object.fromEntries(entries), count };
  }
  return { value, count: 0 };
}
