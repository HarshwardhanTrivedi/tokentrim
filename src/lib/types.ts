/** Shared domain types. Prices are USD per 1M tokens unless the name says otherwise. */

export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code"
  | "rag"
  | "agentic";

export type QualityRequirement = "frontier" | "good-enough" | "cheapest";

/** Where a model sits in its own provider's line-up (not a quality claim). */
export type SizeClass = "flagship" | "mid" | "small";

/** 1 = frontier quality for the task, 2 = solid, 3 = adequate for simple cases. */
export type QualityTier = 1 | 2 | 3;

export interface PriceBand {
  inputPerM: number;
  outputPerM: number;
  /** Price for input tokens served from cache. null = provider has no prompt caching for this model. */
  cacheReadPerM: number | null;
  /** Price for writing tokens into the cache. Equal to inputPerM when there is no write premium. */
  cacheWritePerM: number | null;
}

export interface ModelPricing {
  id: string;
  provider: ProviderId;
  displayName: string;
  size: SizeClass;
  standard: PriceBand;
  /**
   * Optional higher band for long prompts (e.g. Gemini Pro above 200k, Haiku 5.5 above 100k).
   * Applied when the average input tokens per request exceed thresholdTokens.
   */
  longContext?: { thresholdTokens: number } & PriceBand;
  /** Multiplier applied to all token prices in batch mode (0.5 = 50% off). null = no batch API. */
  batchMultiplier: number | null;
  /**
   * Whether the cached-input discount still applies to batched requests. Most providers stack the
   * two; Groq bills every batch token at the batch rate and drops the cache discount. Default true.
   */
  cacheStacksWithBatch?: boolean;
  /** True when the model weights are openly available (served here by a hosted provider). */
  openWeight: boolean;
  sourceUrl: string;
  checkedOn: string; // YYYY-MM-DD
  note?: string;
}

export interface WorkloadLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityRequirement;
  /** 0..1 share of input tokens that is a repeated prefix (system prompt, shared context). */
  cacheablePrefixShare: number;
  /** 0..1 share of requests that can wait up to 24 hours. */
  batchableShare: number;
}

export type LeverId = "downgrade" | "routing" | "caching" | "batch" | "committed";
