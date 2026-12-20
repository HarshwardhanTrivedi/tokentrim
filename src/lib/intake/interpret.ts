import { monthlyCost } from "../engine/cost";
import { getModel } from "../pricing/catalog";
import { type DraftField, type DraftLine, draftToLine } from "../workload/draft";
import { LIMITS } from "../workload/schema";
import { type IntakeLine, type IntakeOutput, IntakeOutputSchema } from "./schema";

/**
 * Turns the intake model's answer into form drafts the user reviews before anything is
 * calculated. Pure and synchronous so it can be tested without calling a model.
 *
 * The model's output is validated twice: here against IntakeOutputSchema (shape), and then
 * each draft against WorkloadLineSchema (ranges). A shape failure rejects the whole answer and
 * the UI falls back to the manual form. A range failure keeps the line but flags the field.
 */

export type IntakeResult =
  | {
      ok: true;
      drafts: DraftLine[];
      /** Fields the model guessed, per draft id. The form marks these for review. */
      inferred: Record<string, DraftField[]>;
      /** Fields that failed validation, per draft id. */
      invalid: Record<string, DraftField[]>;
      note: string;
      truncated: boolean;
    }
  | { ok: false; reason: "not_a_workload" | "invalid_output" };

const toCount = (n: number) => Math.round(n).toLocaleString("en-US");
const toPercent = (n: number) => String(Math.round(n * 10) / 10);

/**
 * People often know their bill but not their request count. The model only reports the bill;
 * the request count that produces it is worked out here, from the same prices the report uses.
 * Returns null when there is nothing to work out or the text gave a count itself.
 */
function requestsFromSpend(line: IntakeLine): number | null {
  if (line.statedMonthlySpendUsd <= 0 || !line.inferred.includes("requestsPerMonth")) return null;
  const perMillion = monthlyCost(getModel(line.modelId), {
    requestsPerMonth: 1_000_000,
    avgInputTokens: line.avgInputTokens,
    avgOutputTokens: line.avgOutputTokens,
  });
  if (perMillion <= 0) return null;
  return Math.max(1, (line.statedMonthlySpendUsd / perMillion) * 1_000_000);
}

const SPEND_NOTE = "Request counts are set to match the bill you gave.";

export function interpretIntake(raw: unknown, makeId: (index: number) => string): IntakeResult {
  const parsed = IntakeOutputSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: "invalid_output" };

  const output: IntakeOutput = parsed.data;
  if (output.status === "not_a_workload" || output.lines.length === 0) {
    return { ok: false, reason: "not_a_workload" };
  }

  const numbersOk = output.lines.every((line) =>
    [
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens,
      line.cacheablePrefixPercent,
      line.batchablePercent,
      line.statedMonthlySpendUsd,
    ].every((n) => Number.isFinite(n)),
  );
  if (!numbersOk) return { ok: false, reason: "invalid_output" };

  const kept = output.lines.slice(0, LIMITS.maxLines);
  const drafts: DraftLine[] = [];
  const inferred: Record<string, DraftField[]> = {};
  const invalid: Record<string, DraftField[]> = {};
  let usedSpend = false;

  kept.forEach((line, i) => {
    const fromSpend = requestsFromSpend(line);
    if (fromSpend !== null) usedSpend = true;
    const draft: DraftLine = {
      id: makeId(i),
      label: line.label.trim().slice(0, LIMITS.maxLabelLength),
      modelId: line.modelId,
      requestsPerMonth: toCount(fromSpend ?? line.requestsPerMonth),
      avgInputTokens: toCount(line.avgInputTokens),
      avgOutputTokens: toCount(line.avgOutputTokens),
      taskType: line.taskType,
      quality: line.quality,
      cacheablePrefixPercent: toPercent(line.cacheablePrefixPercent),
      batchablePercent: toPercent(line.batchablePercent),
    };
    drafts.push(draft);
    inferred[draft.id] = [...new Set(line.inferred)];

    const check = draftToLine(draft);
    if (!check.ok) invalid[draft.id] = Object.keys(check.errors) as DraftField[];
  });

  return {
    ok: true,
    drafts,
    inferred,
    invalid,
    note: [usedSpend ? SPEND_NOTE : "", output.note.trim().slice(0, 300)].filter(Boolean).join(" "),
    truncated: output.lines.length > kept.length,
  };
}
