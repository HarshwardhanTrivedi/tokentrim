import { monthlyCost } from "../engine/cost";
import { getModel } from "../pricing/catalog";
import {
  countText,
  type DraftField,
  type DraftLine,
  draftToLine,
  percentText,
} from "../workload/draft";
import { LIMITS } from "../workload/schema";
import { type IntakeLine, IntakeOutputSchema } from "./schema";

/**
 * Turns the intake model's answer into form drafts the user reviews before anything is
 * calculated. Pure and synchronous so it can be tested without calling a model.
 *
 * The model's output is validated twice: here against IntakeOutputSchema (shape), and then
 * each draft against WorkloadLineSchema (ranges). A shape failure rejects the whole answer and
 * the UI falls back to the manual form. A range failure keeps the line but flags the field.
 */

type IntakeResult =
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

const guessed = (line: IntakeLine, ...fields: DraftField[]) =>
  fields.every((field) => line.inferred.includes(field));

const listCost = (line: IntakeLine) => monthlyCost(getModel(line.modelId), line);

/** Scales the guessed part of a line so it costs `usd` a month. Stated values are never touched. */
function fitToSpend(line: IntakeLine, usd: number): IntakeLine {
  const factor = usd / listCost(line);
  if (!Number.isFinite(factor) || factor <= 0) return line;
  if (guessed(line, "requestsPerMonth")) {
    return { ...line, requestsPerMonth: line.requestsPerMonth * factor };
  }
  if (guessed(line, "avgInputTokens", "avgOutputTokens")) {
    return {
      ...line,
      avgInputTokens: line.avgInputTokens * factor,
      avgOutputTokens: line.avgOutputTokens * factor,
    };
  }
  return line;
}

/**
 * People often know their bill but not their request count. The model only reports the bill;
 * the guesses are fitted to it here, with the same prices the report uses.
 */
function applySpend(lines: IntakeLine[], sharedUsd: number): IntakeLine[] {
  const own = lines.map((line) =>
    line.statedMonthlySpendUsd > 0 ? fitToSpend(line, line.statedMonthlySpendUsd) : line,
  );
  // A shared bill first pays for the uses we know, then the rest is split by guessed cost.
  const isOpen = (line: IntakeLine) =>
    line.statedMonthlySpendUsd <= 0 && guessed(line, "requestsPerMonth");
  const total = (some: IntakeLine[]) => some.reduce((sum, line) => sum + listCost(line), 0);
  const left = sharedUsd - total(own.filter((line) => !isOpen(line)));
  const open = total(own.filter(isOpen));
  if (sharedUsd <= 0 || left <= 0 || open <= 0) return own;
  return own.map((line) => (isOpen(line) ? fitToSpend(line, (listCost(line) / open) * left) : line));
}

const SPEND_NOTE = "Some guesses are set to match the bill you gave.";

export function interpretIntake(raw: unknown, makeId: (index: number) => string): IntakeResult {
  const parsed = IntakeOutputSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: "invalid_output" };

  // z.number() already rejects NaN and Infinity, so every number here is finite.
  const output = parsed.data;
  if (output.status === "not_a_workload" || output.lines.length === 0) {
    return { ok: false, reason: "not_a_workload" };
  }

  const read = output.lines.slice(0, LIMITS.maxLines);
  const kept = applySpend(read, output.sharedMonthlySpendUsd);
  const usedSpend = kept.some((line, i) => line !== read[i]);
  const drafts: DraftLine[] = [];
  const inferred: Record<string, DraftField[]> = {};
  const invalid: Record<string, DraftField[]> = {};

  kept.forEach((line, i) => {
    const draft: DraftLine = {
      id: makeId(i),
      label: line.label.trim().slice(0, LIMITS.maxLabelLength),
      modelId: line.modelId,
      requestsPerMonth: countText(line.requestsPerMonth),
      avgInputTokens: countText(line.avgInputTokens),
      avgOutputTokens: countText(line.avgOutputTokens),
      taskType: line.taskType,
      quality: line.quality,
      cacheablePrefixPercent: percentText(line.cacheablePrefixPercent),
      batchablePercent: percentText(line.batchablePercent),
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
