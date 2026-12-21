import { after } from "next/server";
import { getDb } from "@/lib/db";
import { clientIp, fail, parseBody, withinLimits } from "@/lib/http";
import {
  callIntakeModel,
  INTAKE_MAX_OUTPUT_TOKENS,
  IntakeCallError,
  INTAKE_PROMPT_OVERHEAD_CHARS,
  intakeModel,
  intakeRates,
} from "@/lib/intake/client";
import { costUsd, RateLimiter, SpendLedger, worstCaseCostUsd } from "@/lib/intake/guard";
import { interpretIntake } from "@/lib/intake/interpret";
import { MAX_INTAKE_BYTES } from "@/lib/intake/limits";
import { IntakeRequestSchema } from "@/lib/intake/schema";
import { perIp, reserveSpend, settleSpend } from "@/lib/limits";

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
    if (!limiter.take(who)) return { refusal: fail(429, "rate_limited") };
    if (!ledger.reserve(reserved)) return { refusal: fail(503, "ai_paused_today") };
    return { settle: async (actual: number) => ledger.settle(reserved, actual) };
  }
  try {
    if (!(await withinLimits(db, perIp("intake:ip", who, PER_MINUTE, PER_DAY)))) {
      return { refusal: fail(429, "rate_limited") };
    }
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
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return fail(503, "ai_unavailable");

  const input = await parseBody(request, IntakeRequestSchema, MAX_INTAKE_BYTES);
  if (!input.ok) return input.response;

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
    if (!(error instanceof IntakeCallError)) throw error;
    if (error.reason === "busy") return fail(503, "ai_busy");
    if (error.reason === "daily_limit") return fail(503, "ai_paused_today");
    return error.reason === "timeout" ? fail(504, "ai_timeout") : fail(502, "ai_error");
  } finally {
    // Settling only corrects the day's total, so it can wait until the visitor has the answer.
    after(() => admission.settle(actual));
  }
}
