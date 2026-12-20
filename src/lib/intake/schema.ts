import { z } from "zod";
import { MODELS } from "../pricing/catalog";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "../workload/schema";

/**
 * The shape the intake model must return. It is sent to the API as a JSON schema
 * (structured outputs), so the model can only answer in this shape and can only name
 * models we have prices for. It is deliberately loose on numbers: bounds are checked
 * afterwards by WorkloadLineSchema, so an out-of-range guess shows up as a form error
 * the user can fix instead of failing the whole parse.
 */

export const INTAKE_FIELDS = [
  "label",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "quality",
  "cacheablePrefixPercent",
  "batchablePercent",
] as const;

export type IntakeField = (typeof INTAKE_FIELDS)[number];

const MODEL_IDS = MODELS.map((m) => m.id) as [string, ...string[]];

export const IntakeLineSchema = z.object({
  label: z.string().describe("Short name for this workload, under 60 characters"),
  modelId: z.enum(MODEL_IDS),
  requestsPerMonth: z.number(),
  avgInputTokens: z.number(),
  avgOutputTokens: z.number(),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  cacheablePrefixPercent: z.number(),
  batchablePercent: z.number(),
  statedMonthlySpendUsd: z.number().describe("Monthly US dollars the text gives for this use alone, or 0"),
  inferred: z
    .array(z.enum(INTAKE_FIELDS))
    .describe("Every field whose value the text did not state directly"),
});

export const IntakeOutputSchema = z.object({
  status: z.enum(["ok", "not_a_workload"]),
  lines: z.array(IntakeLineSchema),
  sharedMonthlySpendUsd: z
    .number()
    .describe("Monthly US dollars the text gives for several uses together, or 0"),
  note: z.string().describe("One short sentence for the user, or an empty string"),
});

export type IntakeLine = z.infer<typeof IntakeLineSchema>;
export type IntakeOutput = z.infer<typeof IntakeOutputSchema>;

/** Most characters we accept from the user. Keeps cost per call bounded and junk out. */
export const MAX_INTAKE_CHARS = 2000;
export const MIN_INTAKE_CHARS = 10;

export const IntakeRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(MIN_INTAKE_CHARS, "Describe your usage in a sentence or two")
    .max(MAX_INTAKE_CHARS, `Keep it under ${MAX_INTAKE_CHARS} characters`),
});
