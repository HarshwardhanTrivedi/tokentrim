import Anthropic from "@anthropic-ai/sdk";
import { getDb } from "@/lib/db";
import { fail, readJson } from "@/lib/http";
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
import { reserveSpend, settleSpend, takeHits } from "@/lib/limits";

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

const PER_MINUTE = 4;
const PER_DAY = 25;
const limiter = new RateLimiter({ perMinute: PER_MINUTE, perDay: PER_DAY });
const ledger = new SpendLedger(dailyCap);

/**
 * Rate limit and budget in one place. With a database both are shared by every server
 * instance; if the database is down we refuse the call rather than spend uncounted.
 */
async function admit(who: string, reserved: number) {
  const db = getDb();
  const now = Date.now();
  if (!db) {
    if (!limiter.take(who).allowed) return { refusal: fail(429, "rate_limited") };
    if (!ledger.reserve(reserved)) return { refusal: fail(503, "ai_paused_today") };
    return { settle: async (actual: number) => ledger.settle(reserved, actual) };
  }
  try {
    const allowed = await takeHits(db, [
      { name: "intake:ip", who, max: PER_MINUTE, windowSeconds: 60 },
      { name: "intake:ip", who, max: PER_DAY, windowSeconds: 86_400 },
    ]);
    if (!allowed) return { refusal: fail(429, "rate_limited") };
    if (!(await reserveSpend(db, reserved, dailyCap, now))) {
      return { refusal: fail(503, "ai_paused_today") };
    }
  } catch (error) {
    console.error("Could not check the intake limits:", error);
    return { refusal: fail(503, "ai_unavailable") };
  }
  return {
    // If settling fails the full reservation stays counted, which errs on the safe side.
    settle: (actual: number) =>
      settleSpend(db, reserved, actual, now).catch((error) =>
        console.error("Could not settle the intake spend:", error),
      ),
  };
}

export async function POST(request: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return fail(503, "ai_unavailable");

  const maxBytes = MAX_INTAKE_CHARS * 4 + 100;
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return fail(413, "too_long");
  const body = await readJson(request, maxBytes);
  const input = IntakeRequestSchema.safeParse(body);
  if (!input.success) return fail(400, "bad_input", { message: input.error.issues[0]?.message });

  const rates = intakeRates(intakeModel());
  const reserved = worstCaseCostUsd(
    rates,
    INTAKE_PROMPT_OVERHEAD_CHARS + input.data.text.length,
    INTAKE_MAX_OUTPUT_TOKENS,
  );
  const admission = await admit(clientIp(request.headers), reserved);
  if (admission.refusal) return admission.refusal;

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
    await admission.settle(actual);
  }
}
