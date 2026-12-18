import type { ModelPricing, PriceBand } from "../types";

/**
 * Every price here must match PRICING_SOURCES.md. Prices are USD per 1M tokens.
 * When a provider changes a price: update this file, PRICING_SOURCES.md and the checkedOn date together.
 */

const CHECKED = "2026-12-18";

const OPENAI = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC = "https://platform.claude.com/docs/en/about-claude/pricing";
const GOOGLE = "https://ai.google.dev/gemini-api/docs/pricing";
const MISTRAL = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK = "https://api-docs.deepseek.com/quick_start/pricing/";
const GROQ = "https://console.groq.com/docs/models";

/** OpenAI's "Long" rates apply to the whole request once input exceeds 272,000 tokens. */
const OPENAI_LONG_THRESHOLD = 272_000;

/** Shorthand for a price band. Cache write = the 5-minute (Anthropic) or 30-minute (OpenAI) write price. */
function band(
  inputPerM: number,
  outputPerM: number,
  cacheReadPerM: number | null,
  cacheWritePerM: number | null,
): PriceBand {
  return { inputPerM, outputPerM, cacheReadPerM, cacheWritePerM };
}

export const MODELS: readonly ModelPricing[] = [
  // ---------- OpenAI: cache writes cost 1.25x input (30-minute lifetime) ----------
  {
    id: "gpt-6.3-astra",
    provider: "openai",
    displayName: "GPT-6.3 Astra",
    size: "flagship",
    standard: band(8, 40, 0.4, 10),
    longContext: { thresholdTokens: OPENAI_LONG_THRESHOLD, ...band(16, 60, 0.8, 20) },
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: OPENAI,
    checkedOn: CHECKED,
  },
  {
    id: "gpt-6.2-sol",
    provider: "openai",
    displayName: "GPT-6.2 Sol",
    size: "mid",
    standard: band(2, 10, 0.1, 2.5),
    longContext: { thresholdTokens: OPENAI_LONG_THRESHOLD, ...band(4, 15, 0.2, 5) },
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: OPENAI,
    checkedOn: CHECKED,
  },
  {
    id: "gpt-6.1-terra",
    provider: "openai",
    displayName: "GPT-6.1 Terra",
    size: "mid",
    standard: band(1, 5, 0.05, 1.25),
    longContext: { thresholdTokens: OPENAI_LONG_THRESHOLD, ...band(2, 7.5, 0.1, 2.5) },
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: OPENAI,
    checkedOn: CHECKED,
  },
  {
    id: "gpt-6-luna",
    provider: "openai",
    displayName: "GPT-6 Luna",
    size: "small",
    standard: band(0.1, 0.5, 0.01, 0.125),
    longContext: { thresholdTokens: OPENAI_LONG_THRESHOLD, ...band(0.2, 0.75, 0.02, 0.25) },
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: OPENAI,
    checkedOn: CHECKED,
  },

  // ---------- Anthropic: 5-minute cache writes cost 1.25x input ----------
  {
    id: "claude-fable-5-2",
    provider: "anthropic",
    displayName: "Claude Fable 5.2",
    size: "flagship",
    standard: band(8, 40, 0.2, 10),
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: ANTHROPIC,
    checkedOn: CHECKED,
  },
  {
    id: "claude-opus-5-5",
    provider: "anthropic",
    displayName: "Claude Opus 5.5",
    size: "flagship",
    standard: band(4, 20, 0.2, 5),
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: ANTHROPIC,
    checkedOn: CHECKED,
  },
  {
    id: "claude-sonnet-5-5",
    provider: "anthropic",
    displayName: "Claude Sonnet 5.5",
    size: "mid",
    standard: band(2, 10, 0.1, 2.5),
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: ANTHROPIC,
    checkedOn: CHECKED,
  },
  {
    id: "claude-haiku-5-5",
    provider: "anthropic",
    displayName: "Claude Haiku 5.5",
    size: "small",
    standard: band(0.1, 0.5, 0.01, 0.125),
    longContext: { thresholdTokens: 100_000, ...band(0.5, 2.5, 0.05, 0.625) },
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: ANTHROPIC,
    checkedOn: CHECKED,
  },

  // ---------- Google Gemini: implicit caching, no write premium until 2027-01-12 ----------
  {
    id: "gemini-4-carbon",
    provider: "google",
    displayName: "Gemini 4 Carbon",
    size: "flagship",
    standard: band(4, 20, 0.2, 4),
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: GOOGLE,
    checkedOn: CHECKED,
    note: "From 2027-01-12, Gemini 4 cache writes cost 1.25x input.",
  },
  {
    id: "gemini-4-neon",
    provider: "google",
    displayName: "Gemini 4 Neon",
    size: "flagship",
    standard: band(3, 15, 0.15, 3),
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: GOOGLE,
    checkedOn: CHECKED,
    note: "From 2027-01-12, Gemini 4 cache writes cost 1.25x input.",
  },
  {
    id: "gemini-4-hydrogen",
    provider: "google",
    displayName: "Gemini 4 Hydrogen",
    size: "mid",
    standard: band(1.5, 7.5, 0.075, 1.5),
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: GOOGLE,
    checkedOn: CHECKED,
    note: "From 2027-01-12, Gemini 4 cache writes cost 1.25x input.",
  },
  {
    id: "gemini-3.5-flash-lite",
    provider: "google",
    displayName: "Gemini 3.5 Flash-Lite",
    size: "small",
    standard: band(0.3, 2.5, 0.03, 0.3),
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: GOOGLE,
    checkedOn: CHECKED,
    note: "Assumes implicit caching; explicit caches add a storage fee per hour.",
  },

  // ---------- Mistral: no cache write premium; small models have no cached price ----------
  {
    id: "mistral-large-4",
    provider: "mistral",
    displayName: "Mistral Large 4",
    size: "flagship",
    standard: band(0.7, 2.1, 0.07, 0.7),
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: MISTRAL,
    checkedOn: CHECKED,
  },
  {
    id: "mistral-small-4",
    provider: "mistral",
    displayName: "Mistral Small 4",
    size: "mid",
    standard: band(0.15, 0.6, null, null),
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: MISTRAL,
    checkedOn: CHECKED,
  },
  {
    id: "ministral-3-3b",
    provider: "mistral",
    displayName: "Ministral 3 (3B)",
    size: "small",
    standard: band(0.1, 0.1, null, null),
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: MISTRAL,
    checkedOn: CHECKED,
  },

  // ---------- DeepSeek: peak prices (the conservative case); only two API models exist ----------
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    displayName: "DeepSeek V4 Pro",
    size: "flagship",
    standard: band(1.32, 3.96, 0.044, 1.32),
    batchMultiplier: null,
    openWeight: false,
    sourceUrl: DEEPSEEK,
    checkedOn: CHECKED,
    note: "Peak rates. Off-peak is half price; no batch API listed.",
  },
  {
    id: "deepseek-flash",
    provider: "deepseek",
    displayName: "DeepSeek Flash (V4.1)",
    size: "small",
    standard: band(0.3, 1.2, 0.006, 0.3),
    batchMultiplier: null,
    openWeight: false,
    sourceUrl: DEEPSEEK,
    checkedOn: CHECKED,
    note: "Peak rates. Off-peak is half price; no batch API listed.",
  },

  // ---------- Open-weight on a hosted provider (Groq): cache and batch discounts don't stack ----------
  {
    id: "openai/gpt-oss-120b",
    provider: "groq",
    displayName: "gpt-oss-120b on Groq",
    size: "flagship",
    standard: band(0.33, 0.71, 0.165, 0.33),
    batchMultiplier: 0.5,
    cacheStacksWithBatch: false,
    openWeight: true,
    sourceUrl: GROQ,
    checkedOn: CHECKED,
    note: "Cached input 50% off (console.groq.com/docs/prompt-caching); batch 50% off, not stacked with caching (console.groq.com/docs/batch).",
  },
  {
    id: "openai/gpt-oss-20b",
    provider: "groq",
    displayName: "gpt-oss-20b on Groq",
    size: "small",
    standard: band(0.17, 0.36, 0.085, 0.17),
    batchMultiplier: 0.5,
    cacheStacksWithBatch: false,
    openWeight: true,
    sourceUrl: GROQ,
    checkedOn: CHECKED,
  },
] as const;

const BY_ID = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id: string): ModelPricing {
  const model = BY_ID.get(id);
  if (!model) throw new Error(`Unknown model id: ${id}`);
  return model;
}

export function hasModel(id: string): boolean {
  return BY_ID.has(id);
}
