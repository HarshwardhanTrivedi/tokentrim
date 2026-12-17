import { describe, expect, it } from "vitest";
import { getModel } from "@/lib/pricing/catalog";
import { CACHE_WRITE_SHARE } from "../assumptions";
import { monthlyCost, priceBandFor } from "../cost";

const slice = { requestsPerMonth: 1_000_000, avgInputTokens: 1_000, avgOutputTokens: 200 };

describe("monthlyCost", () => {
  it("prices input and output tokens at list price", () => {
    // 1M requests x 1k in = 1B input tokens at $2/M = $2,000; 200M output at $10/M = $2,000.
    expect(monthlyCost(getModel("claude-sonnet-5-5"), slice)).toBeCloseTo(4_000, 6);
  });

  it("switches to the long-context band above the threshold", () => {
    const haiku = getModel("claude-haiku-5-5");
    expect(priceBandFor(haiku, 100_000).inputPerM).toBe(0.1);
    expect(priceBandFor(haiku, 100_001).inputPerM).toBe(0.5);
  });

  it("gives no caching saving when the repeated prefix is too short to cache", () => {
    const model = getModel("gpt-6.2-sol");
    const short = { ...slice, avgInputTokens: 1_500 }; // 50% prefix = 750 tokens < 1,024
    expect(monthlyCost(model, short, { cacheablePrefixShare: 0.5, batchableShare: 0 })).toBe(
      monthlyCost(model, short),
    );
  });

  it("bills cached tokens as a blend of cache writes and reads", () => {
    const model = getModel("claude-opus-5-5");
    const long = { requestsPerMonth: 1_000, avgInputTokens: 10_000, avgOutputTokens: 0 };
    const cachedPrice = CACHE_WRITE_SHARE * 5 + (1 - CACHE_WRITE_SHARE) * 0.2;
    // 8,000 cached tokens + 2,000 fresh tokens per request, 1,000 requests.
    const expected = (1_000 * (8_000 * cachedPrice + 2_000 * 4)) / 1_000_000;
    expect(monthlyCost(model, long, { cacheablePrefixShare: 0.8, batchableShare: 0 })).toBeCloseTo(
      expected,
      9,
    );
  });

  it("halves the batched share and ignores batch for providers without a batch API", () => {
    const sonnet = getModel("claude-sonnet-5-5");
    expect(monthlyCost(sonnet, slice, { cacheablePrefixShare: 0, batchableShare: 1 })).toBeCloseTo(
      2_000,
      6,
    );
    const deepseek = getModel("deepseek-flash");
    expect(monthlyCost(deepseek, slice, { cacheablePrefixShare: 0, batchableShare: 1 })).toBe(
      monthlyCost(deepseek, slice),
    );
  });
});
