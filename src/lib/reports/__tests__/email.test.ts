import { describe, expect, it, vi } from "vitest";
import { buildReport } from "../../engine/optimize";
import type { WorkloadLine } from "../../types";
import { reportEmail, sendEmail } from "../email";

const line: WorkloadLine = {
  id: "a",
  label: "<b>Click evil.test</b>",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 40_000,
  avgInputTokens: 3_000,
  avgOutputTokens: 350,
  taskType: "chat",
  quality: "good-enough",
  cacheablePrefixShare: 0.7,
  batchableShare: 0,
};
const url = "https://tokentrim.test/r/abcdefghijkl";

describe("report email", () => {
  it("links to the report and leaves out text the visitor typed", () => {
    const message = reportEmail("report", buildReport([line]), url);
    expect(message.text).toContain(url);
    expect(message.html).toContain(`href="${url}"`);
    expect(JSON.stringify(message)).not.toContain("evil.test");
  });

  it("doesn't promise savings to an efficient setup", () => {
    const message = reportEmail("price-alert", buildReport([{ ...line, requestsPerMonth: 10 }]), url);
    expect(message.subject).toContain("already efficient");
    expect(message.text).not.toContain("a year");
  });

  it("reports failure instead of throwing", async () => {
    const message = reportEmail("report", buildReport([line]), url);
    const down = vi.fn().mockRejectedValue(new TypeError("offline"));
    const refused = vi.fn().mockResolvedValue(new Response("", { status: 403 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendEmail("a@b.test", message, {}, down)).toBe(false);
    expect(down).not.toHaveBeenCalled();
    expect(await sendEmail("a@b.test", message, { apiKey: "k" }, down)).toBe(false);
    expect(await sendEmail("a@b.test", message, { apiKey: "k" }, refused)).toBe(false);
  });
});
