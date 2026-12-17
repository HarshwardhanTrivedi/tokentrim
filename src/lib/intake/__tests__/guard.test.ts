import { describe, expect, it } from "vitest";
import { clientIp, RateLimiter, SpendLedger, worstCaseCostUsd } from "../guard";

describe("RateLimiter", () => {
  it("allows a burst up to the per-minute limit, then asks the caller to wait", () => {
    let now = 1_000_000;
    const limiter = new RateLimiter({ perMinute: 2, perDay: 10 }, () => now);
    expect(limiter.take("a").allowed).toBe(true);
    expect(limiter.take("a").allowed).toBe(true);
    const blocked = limiter.take("a");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(limiter.take("b").allowed).toBe(true);
    now += 61_000;
    expect(limiter.take("a").allowed).toBe(true);
  });

  it("enforces the daily limit across minutes", () => {
    let now = 0;
    const limiter = new RateLimiter({ perMinute: 100, perDay: 3 }, () => now);
    for (let i = 0; i < 3; i++) {
      expect(limiter.take("a").allowed).toBe(true);
      now += 120_000;
    }
    expect(limiter.take("a").allowed).toBe(false);
  });
});

describe("SpendLedger", () => {
  it("never lets reservations exceed the daily cap, and frees unused budget on settle", () => {
    const ledger = new SpendLedger(1, () => Date.UTC(2026, 11, 18, 10));
    expect(ledger.reserve(0.4)).toBe(true);
    expect(ledger.reserve(0.4)).toBe(true);
    expect(ledger.reserve(0.4)).toBe(false); // 1.2 > 1
    ledger.settle(0.4, 0.05);
    expect(ledger.spentTodayUsd).toBeCloseTo(0.45);
    expect(ledger.reserve(0.4)).toBe(true);
  });

  it("starts a fresh budget on a new UTC day", () => {
    let now = Date.UTC(2026, 11, 18, 23, 59);
    const ledger = new SpendLedger(1, () => now);
    expect(ledger.reserve(1)).toBe(true);
    expect(ledger.reserve(0.01)).toBe(false);
    now = Date.UTC(2026, 11, 19, 0, 1);
    expect(ledger.reserve(0.5)).toBe(true);
  });

  it("prices the worst case high enough to stay under $5 a day per instance", () => {
    // Opus 5.5 rates, a full 2,000 character request and the 4,000 token output cap.
    const worst = worstCaseCostUsd({ inputPerM: 4, outputPerM: 20 }, 6000 + 2000, 4000);
    expect(worst).toBeGreaterThan(0.08);
    expect(worst).toBeLessThan(0.1);
  });
});

describe("clientIp", () => {
  it("takes the first address from x-forwarded-for", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});
