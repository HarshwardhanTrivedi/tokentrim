import { COMMITTED_DISCOUNT } from "./engine/assumptions";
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

/** For tight spaces such as the hero receipt. */
export const LEVER_SHORT_LABEL: Record<LeverId, string> = {
  ...LEVER_LABEL,
  committed: `Meterline ${formatPercent(COMMITTED_DISCOUNT)}`,
};

export const LEVER_DESCRIPTION: Record<LeverId, string> = {
  downgrade: "Same quality tier, cheaper model",
  routing: "Easy requests go to a small model",
  caching: "Repeated prompt prefix billed at the cached rate",
  batch: "Requests that can wait go through the batch API",
  committed: `Flat ${formatPercent(COMMITTED_DISCOUNT)} off what is left (assumed)`,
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

/** True when an amount would print as $0.00. */
export const roundsToZero = (usd: number) => Math.abs(usd) < 0.005;

/** Whole dollars from $100 up; cents below that so small bills don't all read "$0". */
export function formatUsd(value: number): string {
  return Math.abs(value) >= 100 ? usdWhole.format(value) : usdCents.format(value);
}

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** 40000 -> "40K". */
export function formatCount(value: number): string {
  return compact.format(value);
}

/** A 0..1 share as a whole percentage: 0.3 -> "30%". */
export function formatPercent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

/** A per-1M-token list price as printed by providers: "$8", "$0.10", "$1.25". */
export function formatPricePerM(usd: number): string {
  return `$${Number.isInteger(usd) ? usd : usd.toFixed(2)}`;
}
