import type { LeverId, ProviderId, QualityRequirement, QualityTier, TaskType } from "./types";

/** Human-readable names for the domain enums. UI copy lives here so it stays consistent. */

export const PROVIDER_LABEL: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google Gemini",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Open-weight on Groq",
};

export const TASK_LABEL: Record<TaskType, string> = {
  chat: "Chat / assistant",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY_LABEL: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  "good-enough": "Good enough is fine",
  cheapest: "Cheapest that works",
};

export const TIER_LABEL: Record<QualityTier, string> = {
  1: "Tier 1 · frontier",
  2: "Tier 2 · solid",
  3: "Tier 3 · simple cases",
};

export const LEVER_LABEL: Record<LeverId, string> = {
  downgrade: "Cheaper model",
  routing: "Routing",
  caching: "Prompt caching",
  batch: "Batch API",
  committed: "Meterline committed capacity",
};

const usdWhole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const usdCents = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Whole dollars from $100 up; cents below that so small bills don't all read "$0". */
export function formatUsd(value: number): string {
  return Math.abs(value) >= 100 ? usdWhole.format(value) : usdCents.format(value);
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(
    value,
  );
}
