/**
 * Abuse protection for the intake endpoint: a per-IP rate limit and a daily spend cap.
 *
 * These in-memory versions are used only when no database is configured. On Vercel each warm
 * function instance keeps its own copy, so with a database the endpoint uses the shared
 * versions in lib/limits.ts instead. Clock is injected so tests don't depend on real time.
 */

import type { PriceBand } from "../types";
import { utcDay } from "../limits";

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

interface RateLimitConfig {
  perMinute: number;
  perDay: number;
}

export class RateLimiter {
  private hits = new Map<string, number[]>();

  constructor(
    private config: RateLimitConfig,
    private now: () => number = Date.now,
  ) {}

  /** Records a hit and says whether it is allowed. */
  take(key: string): boolean {
    const now = this.now();
    const dayAgo = now - DAY_MS;
    const recent = (this.hits.get(key) ?? []).filter((t) => t > dayAgo);
    const lastMinute = recent.filter((t) => t > now - MINUTE_MS).length;
    if (recent.length >= this.config.perDay || lastMinute >= this.config.perMinute) return false;
    recent.push(now);
    this.hits.set(key, recent);
    // Drop idle keys now and then so the map can't grow without bound.
    if (this.hits.size > 10_000) {
      for (const [k, times] of this.hits) if (times.at(-1)! <= dayAgo) this.hits.delete(k);
    }
    return true;
  }
}

/**
 * Tracks estimated LLM spend for the current UTC day. A call reserves its worst-case cost
 * before it starts and settles to the real cost after, so many calls at once still can't
 * push the day past the cap.
 */
export class SpendLedger {
  private day = "";
  private spent = 0;

  constructor(
    private dailyCapUsd: number,
    private now: () => number = Date.now,
  ) {}

  private roll() {
    const today = utcDay(this.now());
    if (today !== this.day) {
      this.day = today;
      this.spent = 0;
    }
  }

  reserve(worstCaseUsd: number): boolean {
    this.roll();
    if (this.spent + worstCaseUsd > this.dailyCapUsd) return false;
    this.spent += worstCaseUsd;
    return true;
  }

  /** Replaces a reservation with what the call really cost (0 if it never ran). */
  settle(reservedUsd: number, actualUsd: number) {
    this.roll();
    this.spent = Math.max(0, this.spent - reservedUsd + actualUsd);
  }

  get spentTodayUsd() {
    this.roll();
    return this.spent;
  }
}

/** USD per million tokens. */
export type TokenRates = Pick<PriceBand, "inputPerM" | "outputPerM">;

export function costUsd(rates: TokenRates, inputTokens: number, outputTokens: number): number {
  return (inputTokens * rates.inputPerM + outputTokens * rates.outputPerM) / 1e6;
}

/** Overestimates input tokens (3 characters per token) so the reservation is never too small. */
export function worstCaseCostUsd(rates: TokenRates, promptChars: number, maxOutputTokens: number) {
  return costUsd(rates, Math.ceil(promptChars / 3), maxOutputTokens);
}
