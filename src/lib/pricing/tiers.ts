import type { QualityRequirement, QualityTier, TaskType } from "../types";

/**
 * Quality tier per model per task type. MODEL_TIERS.md holds the source for each placement.
 * 1 = frontier for this task, 2 = solid, 3 = adequate for simple cases, null = not recommended.
 *
 * Columns: chat, classification, summarisation, code, rag, agentic.
 */
type Row = readonly [
  QualityTier | null,
  QualityTier | null,
  QualityTier | null,
  QualityTier | null,
  QualityTier | null,
  QualityTier | null,
];

const TASK_ORDER: readonly TaskType[] = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
];

//                                        chat cls  sum  code rag  agent
const TABLE: Record<string, Row> = {
  "gpt-6.3-astra":           /* OpenAI */ [1,   1,   1,   1,   1,   1],
  "gpt-6.2-sol":                          [1,   1,   1,   2,   1,   2],
  "gpt-6.1-terra":                        [2,   1,   1,   2,   2,   2],
  "gpt-6-luna":                           [3,   2,   2,   null, 3,  null],
  "claude-fable-5-2":        /* Anthr. */ [1,   1,   1,   1,   1,   1],
  "claude-opus-5-5":                      [1,   1,   1,   1,   1,   1],
  "claude-sonnet-5-5":                    [1,   1,   1,   2,   1,   2],
  "claude-haiku-5-5":                     [3,   2,   2,   3,   3,   null],
  "gemini-3.1-pro-preview":  /* Google */ [1,   1,   1,   1,   1,   1],
  "gemini-3.5-flash":                     [2,   1,   1,   2,   2,   2],
  "gemini-3.1-flash-lite":                [3,   2,   2,   null, 3,  null],
  "mistral-large-4":         /* Mistral*/ [2,   1,   1,   2,   2,   3],
  "mistral-small-4":                      [3,   2,   2,   3,   3,   null],
  "ministral-3-3b":                       [null, 3,  3,   null, null, null],
  "deepseek-v4-pro":         /* DeepSk */ [2,   1,   1,   2,   2,   2],
  "deepseek-flash":                       [3,   2,   2,   3,   3,   3],
  "openai/gpt-oss-120b":     /* Groq   */ [2,   1,   2,   2,   2,   3],
  "openai/gpt-oss-20b":                   [3,   2,   3,   3,   3,   null],
};

export function qualityTier(modelId: string, task: TaskType): QualityTier | null {
  const row = TABLE[modelId];
  if (!row) return null;
  return row[TASK_ORDER.indexOf(task)] ?? null;
}

/** Worst tier a requirement accepts. */
export const MAX_TIER: Record<QualityRequirement, QualityTier> = {
  frontier: 1,
  "good-enough": 2,
  cheapest: 3,
};

export function meetsRequirement(
  modelId: string,
  task: TaskType,
  requirement: QualityRequirement,
): boolean {
  const tier = qualityTier(modelId, task);
  return tier !== null && tier <= MAX_TIER[requirement];
}

export function tieredModelIds(): string[] {
  return Object.keys(TABLE);
}
