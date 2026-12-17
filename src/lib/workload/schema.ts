import { z } from "zod";
import { hasModel } from "../pricing/catalog";
import type { QualityRequirement, TaskType, WorkloadLine } from "../types";

/**
 * One schema for a workload line, used everywhere a line crosses a trust boundary:
 * the form, the LLM intake (day 3), and saved reports read back from the database.
 * Shares are 0..1 here; the form shows them as percentages.
 */

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
] as const satisfies readonly TaskType[];

export const QUALITY_REQUIREMENTS = [
  "frontier",
  "good-enough",
  "cheapest",
] as const satisfies readonly QualityRequirement[];

/** Upper bounds keep absurd inputs (typos, pasted junk) out of the engine. */
export const LIMITS = {
  maxLines: 10,
  maxLabelLength: 60,
  maxRequestsPerMonth: 10_000_000_000,
  maxInputTokens: 2_000_000,
  maxOutputTokens: 200_000,
} as const;

export const WorkloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().trim().min(1, "Give this line a name").max(LIMITS.maxLabelLength),
  modelId: z.string().refine(hasModel, "Pick a model from the list"),
  requestsPerMonth: z
    .number()
    .int("Use a whole number")
    .min(1, "At least 1 request")
    .max(LIMITS.maxRequestsPerMonth, "That is more than 10 billion requests"),
  avgInputTokens: z
    .number()
    .int("Use a whole number")
    .min(1, "At least 1 token")
    .max(LIMITS.maxInputTokens, "Above 2M tokens per request"),
  avgOutputTokens: z
    .number()
    .int("Use a whole number")
    .min(1, "At least 1 token")
    .max(LIMITS.maxOutputTokens, "Above 200K tokens per response"),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  cacheablePrefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
}) satisfies z.ZodType<WorkloadLine>;

export const WorkloadSchema = z
  .array(WorkloadLineSchema)
  .min(1, "Add at least one workload line")
  .max(LIMITS.maxLines, `At most ${LIMITS.maxLines} lines`);

/**
 * Parses counts the way people type them: "40000", "40,000", "40k", "1.5M", "200 000".
 * Returns NaN for anything else so the schema can report it.
 */
export function parseCount(raw: string): number {
  const cleaned = raw.trim().toLowerCase().replace(/[,_\s]/g, "");
  if (cleaned === "") return Number.NaN;
  const match = /^(\d+(?:\.\d+)?)([kmb])?$/.exec(cleaned);
  if (!match) return Number.NaN;
  const multiplier = { k: 1e3, m: 1e6, b: 1e9 }[match[2] as "k" | "m" | "b"] ?? 1;
  // Round to dodge float noise such as 1.1 * 1e6 = 1100000.0000000002.
  return Math.round(Number(match[1]) * multiplier);
}
