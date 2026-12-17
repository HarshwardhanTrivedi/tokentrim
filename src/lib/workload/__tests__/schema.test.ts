import { describe, expect, it } from "vitest";
import { draftToLine, exampleDraft, lineToDraft, parseStoredDrafts } from "../draft";
import { parseCount, WorkloadLineSchema } from "../schema";

describe("parseCount", () => {
  it("reads the ways people actually type volumes", () => {
    expect(parseCount("40000")).toBe(40_000);
    expect(parseCount("40,000")).toBe(40_000);
    expect(parseCount("200 000")).toBe(200_000);
    expect(parseCount("40k")).toBe(40_000);
    expect(parseCount("1.5M")).toBe(1_500_000);
    expect(parseCount("1.1m")).toBe(1_100_000);
  });

  it("returns NaN for text that is not a count", () => {
    for (const bad of ["", "abc", "-5", "40kk", "1e6", "4O000"]) {
      expect(parseCount(bad)).toBeNaN();
    }
  });
});

describe("WorkloadLineSchema", () => {
  const valid = {
    id: "l1",
    label: "Ticket tagging",
    modelId: "claude-sonnet-5-5",
    requestsPerMonth: 200_000,
    avgInputTokens: 800,
    avgOutputTokens: 20,
    taskType: "classification",
    quality: "cheapest",
    cacheablePrefixShare: 0.5,
    batchableShare: 1,
  };

  it("accepts a well-formed line", () => {
    expect(WorkloadLineSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects models that are not in the price catalogue", () => {
    const r = WorkloadLineSchema.safeParse({ ...valid, modelId: "gpt-4" });
    expect(r.success).toBe(false);
  });

  it("rejects shares outside 0..1 and unknown task types", () => {
    expect(WorkloadLineSchema.safeParse({ ...valid, batchableShare: 1.2 }).success).toBe(false);
    expect(WorkloadLineSchema.safeParse({ ...valid, taskType: "translation" }).success).toBe(false);
  });
});

describe("draftToLine", () => {
  it("turns the example draft into a valid line with shares as fractions", () => {
    const r = draftToLine(exampleDraft());
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.line.requestsPerMonth).toBe(40_000);
      expect(r.line.cacheablePrefixShare).toBeCloseTo(0.7);
    }
  });

  it("reports errors against the form field the user typed in", () => {
    const r = draftToLine({
      ...exampleDraft(),
      requestsPerMonth: "lots",
      cacheablePrefixPercent: "150",
      label: " ",
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.requestsPerMonth).toMatch(/number/i);
      expect(r.errors.cacheablePrefixPercent).toMatch(/percentage/i);
      expect(r.errors.label).toBeDefined();
    }
  });

  it("round-trips through lineToDraft", () => {
    const first = draftToLine(exampleDraft());
    if (!first.ok) throw new Error("example draft should be valid");
    const again = draftToLine(lineToDraft(first.line));
    expect(again).toEqual(first);
  });
});

describe("parseStoredDrafts", () => {
  it("rejects stale or tampered localStorage data instead of crashing the form", () => {
    expect(parseStoredDrafts([exampleDraft()])).not.toBeNull();
    expect(parseStoredDrafts(null)).toBeNull();
    expect(parseStoredDrafts([])).toBeNull();
    expect(parseStoredDrafts([{ ...exampleDraft(), taskType: "poetry" }])).toBeNull();
    expect(parseStoredDrafts("not json")).toBeNull();
  });
});
