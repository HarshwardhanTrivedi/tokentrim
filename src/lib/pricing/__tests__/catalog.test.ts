import { describe, expect, it } from "vitest";
import { MODELS } from "../catalog";
import { tieredModelIds } from "../tiers";

describe("price catalogue", () => {
  it("has a quality-tier row for every model, and no row for a model it doesn't price", () => {
    expect([...tieredModelIds()].sort()).toEqual(MODELS.map((m) => m.id).sort());
  });

  it("covers at least six providers, each with a flagship and a small model", () => {
    const providers = new Set(MODELS.map((m) => m.provider));
    expect(providers.size).toBeGreaterThanOrEqual(6);
    for (const provider of providers) {
      const sizes = MODELS.filter((m) => m.provider === provider).map((m) => m.size);
      expect(sizes, provider).toContain("flagship");
      expect(sizes, provider).toContain("small");
    }
  });

  it("only uses positive prices, with cache reads cheaper than fresh input", () => {
    for (const m of MODELS) {
      for (const band of [m.standard, m.longContext].filter((b) => b !== undefined)) {
        expect(band.inputPerM, m.id).toBeGreaterThan(0);
        expect(band.outputPerM, m.id).toBeGreaterThan(0);
        if (band.cacheReadPerM !== null) expect(band.cacheReadPerM, m.id).toBeLessThan(band.inputPerM);
      }
    }
  });
});
