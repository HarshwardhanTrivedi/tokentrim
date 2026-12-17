import { z } from "zod";
import type { QualityRequirement, TaskType, WorkloadLine } from "../types";
import { LIMITS, parseCount, QUALITY_REQUIREMENTS, TASK_TYPES, WorkloadLineSchema } from "./schema";

/**
 * What the form edits. Numbers stay as the raw text the user typed, so a half-typed value
 * ("40,0") never gets silently rewritten. Shares are whole percentages (0-100) here.
 * A draft only becomes a WorkloadLine after it passes WorkloadLineSchema.
 */
export interface DraftLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: string;
  avgInputTokens: string;
  avgOutputTokens: string;
  taskType: TaskType;
  quality: QualityRequirement;
  cacheablePrefixPercent: string;
  batchablePercent: string;
}

export type DraftField = Exclude<keyof DraftLine, "id">;
export type FieldErrors = Partial<Record<DraftField, string>>;

/** Shape check for drafts read back from localStorage, which may be stale or hand-edited. */
const StoredDraftSchema = z
  .array(
    z.object({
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
    }),
  )
  .min(1)
  .max(LIMITS.maxLines);

export function parseStoredDrafts(value: unknown): DraftLine[] | null {
  const result = StoredDraftSchema.safeParse(value);
  return result.success ? result.data : null;
}

/** A realistic starting point: a support bot on a flagship model, the case the brief describes. */
export function exampleDraft(id = "line-1"): DraftLine {
  return {
    id,
    label: "Support chatbot",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: "40,000",
    avgInputTokens: "3,000",
    avgOutputTokens: "350",
    taskType: "chat",
    quality: "good-enough",
    cacheablePrefixPercent: "70",
    batchablePercent: "0",
  };
}

export function blankDraft(id: string, modelId = "gpt-6.3-astra"): DraftLine {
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

function parsePercent(raw: string): number {
  const cleaned = raw.trim().replace(/%$/, "");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return Number.NaN;
  return Number(cleaned) / 100;
}

/** Maps schema paths back onto the form fields that produced them. */
const FIELD_FOR_PATH: Record<string, DraftField> = {
  label: "label",
  modelId: "modelId",
  requestsPerMonth: "requestsPerMonth",
  avgInputTokens: "avgInputTokens",
  avgOutputTokens: "avgOutputTokens",
  taskType: "taskType",
  quality: "quality",
  cacheablePrefixShare: "cacheablePrefixPercent",
  batchableShare: "batchablePercent",
};

export type DraftResult =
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
    const field = FIELD_FOR_PATH[String(issue.path[0])];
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

const formatCount = (n: number) => n.toLocaleString("en-US");

export function lineToDraft(line: WorkloadLine): DraftLine {
  return {
    id: line.id,
    label: line.label,
    modelId: line.modelId,
    requestsPerMonth: formatCount(line.requestsPerMonth),
    avgInputTokens: formatCount(line.avgInputTokens),
    avgOutputTokens: formatCount(line.avgOutputTokens),
    taskType: line.taskType,
    quality: line.quality,
    cacheablePrefixPercent: String(Math.round(line.cacheablePrefixShare * 100)),
    batchablePercent: String(Math.round(line.batchableShare * 100)),
  };
}
