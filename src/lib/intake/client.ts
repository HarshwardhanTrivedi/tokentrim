import "server-only";
import { z } from "zod";
import { getModel, hasModel } from "../pricing/catalog";
import type { TokenRates } from "./guard";
import { buildIntakeUserMessage, INTAKE_SYSTEM_PROMPT } from "./prompt";
import { IntakeOutputSchema } from "./schema";

/**
 * The one place the app talks to an LLM. Called only from the API route: the key is read from
 * the environment at request time and never reaches the browser bundle.
 */

/**
 * Enough for ten lines plus brief reasoning. Groq's free plan allows 8,000 tokens a minute,
 * prompt included, so this also has to leave room for the prompt.
 */
export const INTAKE_MAX_OUTPUT_TOKENS = 3000;
const TIMEOUT_MS = 25_000;
const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

/**
 * gpt-oss-120b on Groq: free to run, and one of two models there that enforce a JSON schema
 * while writing. INTAKE_MODEL swaps it without a code change.
 */
export function intakeModel(): string {
  return process.env.INTAKE_MODEL?.trim() || "openai/gpt-oss-120b";
}

/** Paid prices from our own catalog; an unknown model is priced high so the cap stays safe. */
export function intakeRates(model: string): TokenRates {
  if (!hasModel(model)) return { inputPerM: 10, outputPerM: 50 };
  const { standard } = getModel(model);
  return { inputPerM: standard.inputPerM, outputPerM: standard.outputPerM };
}

// The JSON schema is sent with every call and counts as input.
const JSON_SCHEMA = z.toJSONSchema(IntakeOutputSchema);
export const INTAKE_PROMPT_OVERHEAD_CHARS =
  INTAKE_SYSTEM_PROMPT.length + JSON.stringify(JSON_SCHEMA).length + 200;

export type IntakeCallResult =
  | { kind: "ok"; output: unknown; inputTokens: number; outputTokens: number }
  | { kind: "refused" | "truncated" | "unparsed"; inputTokens: number; outputTokens: number };

/** Why a call gave no answer. "daily_limit" means trying again in a minute won't help. */
export class IntakeCallError extends Error {
  constructor(readonly reason: "timeout" | "busy" | "daily_limit" | "failed") {
    super(`Intake call: ${reason}`);
  }
}

const ResponseSchema = z.object({
  choices: z
    .array(
      z.object({
        finish_reason: z.string().nullish(),
        message: z.object({ content: z.string().nullish(), refusal: z.string().nullish() }),
      }),
    )
    .min(1),
  usage: z.object({ prompt_tokens: z.number(), completion_tokens: z.number() }),
});

/** One attempt, no retries: the budget reserves one call, and the visitor can press the button again. */
export async function callIntakeModel(
  apiKey: string,
  text: string,
  fetcher: typeof fetch = fetch,
): Promise<IntakeCallResult> {
  let res: Response;
  let body: unknown;
  try {
    res = await fetcher(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: intakeModel(),
        max_completion_tokens: INTAKE_MAX_OUTPUT_TOKENS,
        reasoning_effort: "low",
        messages: [
          { role: "system", content: INTAKE_SYSTEM_PROMPT },
          { role: "user", content: buildIntakeUserMessage(text) },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "workload_lines", strict: true, schema: JSON_SCHEMA },
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    body = await res.json().catch(() => null);
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new IntakeCallError(timedOut ? "timeout" : "failed");
  }

  if (res.status === 429) {
    // Per-minute limits clear within a minute; a longer wait means the day's allowance is used up.
    const waitSeconds = Number(res.headers.get("retry-after") ?? 0);
    throw new IntakeCallError(waitSeconds > 120 ? "daily_limit" : "busy");
  }
  const parsed = ResponseSchema.safeParse(body);
  if (!res.ok || !parsed.success) {
    console.error("The intake call failed with status", res.status);
    throw new IntakeCallError("failed");
  }

  const { choices, usage } = parsed.data;
  const { message, finish_reason } = choices[0];
  const tokens = { inputTokens: usage.prompt_tokens, outputTokens: usage.completion_tokens };
  if (message.refusal) return { kind: "refused", ...tokens };
  if (finish_reason === "length") return { kind: "truncated", ...tokens };
  try {
    return { kind: "ok", output: JSON.parse(message.content ?? ""), ...tokens };
  } catch {
    return { kind: "unparsed", ...tokens };
  }
}
