import { describe, expect, it } from "vitest";
import type { WorkloadLine } from "@/lib/types";
import { forecastReport } from "../forecast";
import { buildReport } from "../optimize";

const lines: WorkloadLine[] = [
  {
    id: "a",
    label: "Support bot",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 3_000,
    avgOutputTokens: 350,
    taskType: "chat",
    quality: "good-enough",
    cacheablePrefixShare: 0.7,
    batchableShare: 0,
  },
  {
    id: "b",
    label: "Tagging",
    modelId: "claude-sonnet-5-5",
    requestsPerMonth: 150_000,
    avgInputTokens: 800,
    avgOutputTokens: 20,
    taskType: "classification",
    quality: "cheapest",
    cacheablePrefixShare: 0,
    batchableShare: 1,
  },
];

describe("forecastReport", () => {
  it("at 1x is exactly today's report", () => {
    expect(forecastReport(lines, 1)).toEqual(buildReport(lines));
  });

  it("scales bills and savings with volume, keeping the same recommendations", () => {
    const today = buildReport(lines);
    const tripled = forecastReport(lines, 3);
    expect(tripled.currentMonthly).toBeCloseTo(today.currentMonthly * 3, 6);
    expect(tripled.optimisedMonthly).toBeCloseTo(today.optimisedMonthly * 3, 6);
    expect(tripled.savingAnnual).toBeCloseTo(today.savingAnnual * 3, 6);
    expect(tripled.lines.map((l) => l.recommendedModelId)).toEqual(
      today.lines.map((l) => l.recommendedModelId),
    );
    // The input lines themselves are untouched.
    expect(lines[0].requestsPerMonth).toBe(40_000);
  });

  it("refuses a factor that isn't a positive number", () => {
    for (const bad of [0, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => forecastReport(lines, bad)).toThrow(RangeError);
    }
  });
});
