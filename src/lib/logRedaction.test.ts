import { expect, it } from "vitest";
import { redactLogJson, REDACTED } from "./logRedaction";
it("redacts nested sensitive fields without mutating the source", () => {
  const original = { api_key: "fake-key", profile: { email: "demo@example.test" }, nested: [{ Authorization: "Bearer fake" }], guests: 2 };
  const result = redactLogJson(original);
  expect(result.count).toBe(3);
  expect(JSON.stringify(result.value)).not.toContain("fake");
  expect(result.value).toEqual({ api_key: REDACTED, profile: { email: REDACTED }, nested: [{ Authorization: REDACTED }], guests: 2 });
  expect(original.api_key).toBe("fake-key");
});
