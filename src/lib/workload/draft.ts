import { z } from "zod";
import { QUALITY_REQUIREMENTS, TASK_TYPES, type WorkloadLine } from "../types";
import { LIMITS, parseCount, WorkloadLineSchema } from "./schema";

/**
 * What the form edits. Numbers stay as the raw text the user typed, so a half-typed value
 * ("40,0") never gets silently rewritten. Shares are percentages (0-100) here.
 * A draft only becomes a WorkloadLine after it passes WorkloadLineSchema.
 */
const DraftLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().max(LIMITS.maxLabelLength),
  modelId: z.string(),
  requestsPerMonth: z.string().max(32),
  avgInputTokens: z.string().max(32),
  avgOutputTokens: z.string().max(32),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  cacheablePrefixPercent: z.string().max(8),
  batchablePercent: z.string().max(8),
});

export type DraftLine = z.infer<typeof DraftLineSchema>;

/** Every field the user edits (all but the id). */
export const DRAFT_FIELDS = DraftLineSchema.keyof().exclude(["id"]).options;
export type DraftField = (typeof DRAFT_FIELDS)[number];
export type FieldErrors = Partial<Record<DraftField, string>>;

/** Shape check for drafts read back from localStorage, which may be stale or hand-edited. */
const StoredDraftsSchema = z.array(DraftLineSchema).min(1).max(LIMITS.maxLines);

export function parseStoredDrafts(value: unknown): DraftLine[] | null {
  const result = StoredDraftsSchema.safeParse(value);
  return result.success ? result.data : null;
}

const DEFAULT_MODEL_ID = "gpt-6.3-astra";

export function blankDraft(id: string, modelId = DEFAULT_MODEL_ID): DraftLine {
  return {
    id,
    label: "",
    modelId,
    requestsPerMonth: "",
    avgInputTokens: "",
    avgOutputTokens: "",
    taskType: "chat",
    quality: "good-enough",
    cacheablePrefixPercent: "0",
    batchablePercent: "0",
  };
}

/** A realistic starting point: a support bot on a flagship model, the case the brief describes. */
export function exampleDraft(id = "line-1"): DraftLine {
  return {
    ...blankDraft(id),
    label: "Support chatbot",
    requestsPerMonth: "40,000",
    avgInputTokens: "3,000",
    avgOutputTokens: "350",
    cacheablePrefixPercent: "70",
  };
}

/** A count as the form shows it: 40000.4 -> "40,000". */
export const countText = (n: number) => Math.round(n).toLocaleString("en-US");
/** A 0-100 percentage as the form shows it, to one decimal: 33.333 -> "33.3". */
export const percentText = (percent: number) => String(Math.round(percent * 10) / 10);

function parsePercent(raw: string): number {
  const cleaned = raw.trim().replace(/%$/, "");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return Number.NaN;
  return Number(cleaned) / 100;
}

/** Maps a schema path back onto the form field that produced it. Only the shares are renamed. */
const RENAMED: Record<string, DraftField> = {
  cacheablePrefixShare: "cacheablePrefixPercent",
  batchableShare: "batchablePercent",
};
const fieldForPath = (path: string): DraftField | undefined =>
  RENAMED[path] ?? DRAFT_FIELDS.find((f) => f === path);

type DraftResult =
  | { ok: true; line: WorkloadLine }
  | { ok: false; errors: FieldErrors };

export function draftToLine(draft: DraftLine): DraftResult {
  const candidate = {
    id: draft.id,
    label: draft.label,
    modelId: draft.modelId,
    requestsPerMonth: parseCount(draft.requestsPerMonth),
    avgInputTokens: parseCount(draft.avgInputTokens),
    avgOutputTokens: parseCount(draft.avgOutputTokens),
    taskType: draft.taskType,
    quality: draft.quality,
    cacheablePrefixShare: parsePercent(draft.cacheablePrefixPercent),
    batchableShare: parsePercent(draft.batchablePercent),
  };
  const result = WorkloadLineSchema.safeParse(candidate);
  if (result.success) return { ok: true, line: result.data };

  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = fieldForPath(String(issue.path[0]));
    if (!field || errors[field]) continue;
    // NaN means the text could not be read as a number at all; say that instead of "expected number".
    const value = candidate[issue.path[0] as keyof typeof candidate];
    if (draft[field].trim() === "") errors[field] = "Required";
    else if (field.endsWith("Percent")) errors[field] = "Enter a percentage from 0 to 100";
    else if (typeof value === "number" && Number.isNaN(value))
      errors[field] = "Enter a number, e.g. 40000 or 40k";
    else errors[field] = issue.message;
  }
  return { ok: false, errors };
}

export function lineToDraft(line: WorkloadLine): DraftLine {
  return {
    id: line.id,
    label: line.label,
    modelId: line.modelId,
    requestsPerMonth: countText(line.requestsPerMonth),
    avgInputTokens: countText(line.avgInputTokens),
    avgOutputTokens: countText(line.avgOutputTokens),
    taskType: line.taskType,
    quality: line.quality,
    cacheablePrefixPercent: percentText(line.cacheablePrefixShare * 100),
    batchablePercent: percentText(line.batchableShare * 100),
  };
}
