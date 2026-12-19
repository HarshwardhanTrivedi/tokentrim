import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { getModel, hasModel } from "../pricing/catalog";
import { buildIntakeUserMessage, INTAKE_SYSTEM_PROMPT } from "./prompt";
import { IntakeOutputSchema } from "./schema";
import type { TokenRates } from "./guard";

/**
 * The one place the app talks to an LLM. Server only: the key is read from the environment
 * at request time and never reaches the browser bundle.
 */

export const INTAKE_MAX_OUTPUT_TOKENS = 4000;
const TIMEOUT_MS = 25_000;

/**
 * Reading a short description into fields is small extraction work, so the default is the
 * cheapest Claude model. INTAKE_MODEL swaps it without a code change.
 */
export function intakeModel(): string {
  return process.env.INTAKE_MODEL?.trim() || "claude-haiku-5-5";
}

/** Prices from our own catalog; an unknown model is priced high so the cap stays safe. */
export function intakeRates(model: string): TokenRates {
  if (!hasModel(model)) return { inputPerM: 10, outputPerM: 50 };
  const { standard } = getModel(model);
  return { inputPerM: standard.inputPerM, outputPerM: standard.outputPerM };
}

export const INTAKE_PROMPT_OVERHEAD_CHARS = INTAKE_SYSTEM_PROMPT.length + 200;

export type IntakeCallResult =
  | { kind: "ok"; output: unknown; inputTokens: number; outputTokens: number }
  | { kind: "refused" | "truncated" | "unparsed"; inputTokens: number; outputTokens: number };

export async function callIntakeModel(apiKey: string, text: string): Promise<IntakeCallResult> {
  // No retries: the budget reserves one call, and the visitor can simply press the button again.
  const client = new Anthropic({ apiKey, timeout: TIMEOUT_MS, maxRetries: 0 });
  const response = await client.messages.parse({
    model: intakeModel(),
    max_tokens: INTAKE_MAX_OUTPUT_TOKENS,
    system: INTAKE_SYSTEM_PROMPT,
    output_config: { effort: "low", format: zodOutputFormat(IntakeOutputSchema) },
    messages: [{ role: "user", content: buildIntakeUserMessage(text) }],
  });

  const usage = {
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
  };
  if (response.stop_reason === "refusal") return { kind: "refused", ...usage };
  if (response.stop_reason === "max_tokens") return { kind: "truncated", ...usage };
  if (response.parsed_output == null) return { kind: "unparsed", ...usage };
  return { kind: "ok", output: response.parsed_output, ...usage };
}
