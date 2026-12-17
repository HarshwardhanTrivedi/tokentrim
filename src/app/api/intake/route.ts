import Anthropic from "@anthropic-ai/sdk";
import {
  callIntakeModel,
  INTAKE_MAX_OUTPUT_TOKENS,
  INTAKE_PROMPT_OVERHEAD_CHARS,
  intakeModel,
  intakeRates,
} from "@/lib/intake/client";
import { clientIp, costUsd, RateLimiter, SpendLedger, worstCaseCostUsd } from "@/lib/intake/guard";
import { interpretIntake } from "@/lib/intake/interpret";
import { IntakeRequestSchema, MAX_INTAKE_CHARS } from "@/lib/intake/schema";

/**
 * POST /api/intake  { text }  ->  { drafts, inferred, invalid, note, truncated }
 *
 * Every failure returns a short code the UI maps to a message, and the UI keeps the manual
 * form usable throughout, so the calculator works with the AI switched off.
 */

export const maxDuration = 30;

const HARD_DAILY_CAP_USD = 5;
const dailyCap = Math.min(
  Number(process.env.INTAKE_DAILY_BUDGET_USD) || 4,
  HARD_DAILY_CAP_USD,
);

const limiter = new RateLimiter({ perMinute: 4, perDay: 25 });
const ledger = new SpendLedger(dailyCap);

const fail = (status: number, error: string, extra: Record<string, unknown> = {}) =>
  Response.json({ error, ...extra }, { status });

export async function POST(request: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return fail(503, "ai_unavailable");

  // Refuse oversized bodies before parsing them.
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_INTAKE_CHARS * 4 + 100) return fail(413, "too_long");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "bad_request");
  }
  const input = IntakeRequestSchema.safeParse(body);
  if (!input.success) return fail(400, "bad_input", { message: input.error.issues[0]?.message });

  const rate = limiter.take(clientIp(request.headers));
  if (!rate.allowed) {
    return Response.json(
      { error: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const rates = intakeRates(intakeModel());
  const reserved = worstCaseCostUsd(
    rates,
    INTAKE_PROMPT_OVERHEAD_CHARS + input.data.text.length,
    INTAKE_MAX_OUTPUT_TOKENS,
  );
  if (!ledger.reserve(reserved)) return fail(503, "ai_paused_today");

  let actual = 0;
  try {
    const result = await callIntakeModel(apiKey, input.data.text);
    actual = costUsd(rates, result.inputTokens, result.outputTokens);
    if (result.kind !== "ok") return fail(422, "could_not_read");

    const interpreted = interpretIntake(result.output, () => crypto.randomUUID());
    if (!interpreted.ok) return fail(422, interpreted.reason);
    return Response.json(interpreted);
  } catch (error) {
    // Unknown outcome: keep the full reservation so the cap errs on the safe side.
    actual = reserved;
    if (error instanceof Anthropic.APIConnectionTimeoutError) return fail(504, "ai_timeout");
    if (error instanceof Anthropic.RateLimitError) return fail(503, "ai_busy");
    if (error instanceof Anthropic.APIError) return fail(502, "ai_error");
    throw error;
  } finally {
    ledger.settle(reserved, actual);
  }
}
