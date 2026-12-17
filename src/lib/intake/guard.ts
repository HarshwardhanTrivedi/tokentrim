/**
 * Abuse protection for the intake endpoint: a per-IP rate limit and a daily spend cap.
 *
 * Both are in memory. On Vercel each warm function instance keeps its own copy, so these
 * are a first line, not the guarantee. The hard guarantee that we can't spend more than
 * $5 a day is the spend limit set on the API key's workspace, plus the per-call worst case
 * below. Clock is injected so tests don't depend on real time.
 */

export interface RateLimitConfig {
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
  take(key: string): { allowed: boolean; retryAfterSeconds: number } {
    const now = this.now();
    const dayAgo = now - 86_400_000;
    const recent = (this.hits.get(key) ?? []).filter((t) => t > dayAgo);
    const lastMinute = recent.filter((t) => t > now - 60_000);

    if (recent.length >= this.config.perDay) {
      return { allowed: false, retryAfterSeconds: Math.ceil((recent[0] + 86_400_000 - now) / 1000) };
    }
    if (lastMinute.length >= this.config.perMinute) {
      return { allowed: false, retryAfterSeconds: Math.ceil((lastMinute[0] + 60_000 - now) / 1000) };
    }
    recent.push(now);
    this.hits.set(key, recent);
    // Drop idle keys now and then so the map can't grow without bound.
    if (this.hits.size > 10_000) {
      for (const [k, times] of this.hits) if (times.at(-1)! <= dayAgo) this.hits.delete(k);
    }
    return { allowed: true, retryAfterSeconds: 0 };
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
    const today = new Date(this.now()).toISOString().slice(0, 10);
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
export interface TokenRates {
  inputPerM: number;
  outputPerM: number;
}

export function costUsd(rates: TokenRates, inputTokens: number, outputTokens: number): number {
  return (inputTokens * rates.inputPerM + outputTokens * rates.outputPerM) / 1e6;
}

/** Overestimates input tokens (3 characters per token) so the reservation is never too small. */
export function worstCaseCostUsd(rates: TokenRates, promptChars: number, maxOutputTokens: number) {
  return costUsd(rates, Math.ceil(promptChars / 3), maxOutputTokens);
}

/** Reads the caller's IP from the proxy header Vercel sets. Falls back to one shared bucket. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || headers.get("x-real-ip") || "unknown";
}
