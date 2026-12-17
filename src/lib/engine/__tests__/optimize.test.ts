import { describe, expect, it } from "vitest";
import { qualityTier } from "@/lib/pricing/tiers";
import type { WorkloadLine } from "@/lib/types";
import { buildReport, optimiseLine } from "../optimize";

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1",
    label: "Support bot",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 4_000,
    avgOutputTokens: 400,
    taskType: "chat",
    quality: "good-enough",
    cacheablePrefixShare: 0.7,
    batchableShare: 0.2,
    ...overrides,
  };
}

const SAMPLES: WorkloadLine[] = [
  line(),
  line({ id: "l2", quality: "frontier", modelId: "claude-fable-5-2", taskType: "code" }),
  line({ id: "l3", taskType: "classification", quality: "cheapest", requestsPerMonth: 200_000 }),
  line({ id: "l4", modelId: "deepseek-flash", taskType: "summarisation", batchableShare: 1 }),
  line({ id: "l5", modelId: "gemini-3.1-pro-preview", avgInputTokens: 250_000, quality: "frontier" }),
  line({ id: "l6", modelId: "openai/gpt-oss-20b", cacheablePrefixShare: 0, batchableShare: 0 }),
];

describe("optimiseLine", () => {
  it("never double-counts: lever savings add up exactly to the total saving", () => {
    for (const l of SAMPLES) {
      const r = optimiseLine(l);
      const sum = r.steps.reduce((acc, s) => acc + s.saving, 0);
      expect(sum).toBeCloseTo(r.currentMonthly - r.optimisedMonthly, 6);
      // Each lever starts where the previous one ended.
      for (let i = 1; i < r.steps.length; i++) {
        expect(r.steps[i].costBefore).toBeCloseTo(r.steps[i - 1].costAfter, 9);
      }
    }
  });

  it("measures caching on the recommended model, not on the model being replaced", () => {
    const r = optimiseLine(line());
    expect(r.recommendedModelId).not.toBe("gpt-6.3-astra");
    const caching = r.steps.find((s) => s.lever === "caching")!;
    const downgrade = r.steps.find((s) => s.lever === "downgrade")!;
    expect(caching.costBefore).toBeCloseTo(downgrade.costAfter, 9);
    // Caching on the cheaper model can never save more than that model costs.
    expect(caching.saving).toBeLessThan(downgrade.costAfter);
  });

  it("only recommends tier-1 models when the user needs frontier quality", () => {
    const r = optimiseLine(line({ quality: "frontier", taskType: "agentic" }));
    expect(qualityTier(r.recommendedModelId, "agentic")).toBe(1);
    for (const o of r.topOptions) expect(o.tier).toBe(1);
  });

  it("routes only frontier lines, and never to a model below good-enough", () => {
    expect(optimiseLine(line({ quality: "cheapest" })).routing).toBeNull();
    const r = optimiseLine(line({ quality: "frontier", modelId: "claude-fable-5-2" }));
    expect(r.routing).not.toBeNull();
    expect(qualityTier(r.routing!.targetModelId, "chat")).toBeLessThanOrEqual(2);
  });

  it("returns at most three options, cheapest first", () => {
    const r = optimiseLine(line());
    expect(r.topOptions.length).toBeLessThanOrEqual(3);
    for (let i = 1; i < r.topOptions.length; i++) {
      expect(r.topOptions[i].monthlyCost).toBeGreaterThanOrEqual(r.topOptions[i - 1].monthlyCost);
    }
  });
});

describe("buildReport", () => {
  it("calls a small, already-cheap setup efficient instead of inventing savings", () => {
    const report = buildReport([
      line({ modelId: "ministral-3-3b", taskType: "classification", quality: "cheapest", requestsPerMonth: 5_000 }),
    ]);
    expect(report.verdict).toBe("already-efficient");
  });

  it("flags large frontier-model workloads as high savings and totals the levers", () => {
    const report = buildReport(SAMPLES);
    expect(report.verdict).toBe("high-savings");
    const byLever = Object.values(report.savingByLever).reduce((a, b) => a + b, 0);
    expect(byLever).toBeCloseTo(report.savingMonthly, 6);
    expect(report.savingAnnual).toBeCloseTo(report.savingMonthly * 12, 6);
  });
});
