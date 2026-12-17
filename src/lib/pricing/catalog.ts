import type { ModelPricing } from "../types";

/**
 * Every price here must match PRICING_SOURCES.md. Prices are USD per 1M tokens.
 * When a provider changes a price: update this file, PRICING_SOURCES.md and the checkedOn date together.
 */

const CHECKED = "2026-12-17";

const OPENAI = "https://developers.openai.com/api/docs/pricing";
const OPENAI_CACHE = "https://developers.openai.com/api/docs/guides/prompt-caching";
const ANTHROPIC = "https://platform.claude.com/docs/en/about-claude/pricing";
const GOOGLE = "https://ai.google.dev/gemini-api/docs/pricing";
const MISTRAL = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK = "https://api-docs.deepseek.com/quick_start/pricing/";
const GROQ = "https://console.groq.com/docs/models";

/** OpenAI GPT-5.6+ charge 1.25x input for cache writes (default 30-minute lifetime). */
const OPENAI_WRITE = 1.25;

export const MODELS: readonly ModelPricing[] = [
  // ---------- OpenAI ----------
  {
    id: "gpt-6.3-astra",
    provider: "openai",
    displayName: "GPT-6.3 Astra",
    size: "flagship",
    standard: { inputPerM: 8, outputPerM: 40, cacheReadPerM: 0.4, cacheWritePerM: 8 * OPENAI_WRITE },
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: OPENAI,
    checkedOn: CHECKED,
    note: `Cache write premium from ${OPENAI_CACHE}`,
  },
  {
    id: "gpt-6.2-sol",
    provider: "openai",
    displayName: "GPT-6.2 Sol",
    size: "mid",
    standard: { inputPerM: 2, outputPerM: 10, cacheReadPerM: 0.1, cacheWritePerM: 2 * OPENAI_WRITE },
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
    standard: { inputPerM: 1, outputPerM: 5, cacheReadPerM: 0.05, cacheWritePerM: 1 * OPENAI_WRITE },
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
    standard: { inputPerM: 0.1, outputPerM: 0.5, cacheReadPerM: 0.01, cacheWritePerM: 0.1 * OPENAI_WRITE },
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: OPENAI,
    checkedOn: CHECKED,
  },

  // ---------- Anthropic (5-minute cache write prices) ----------
  {
    id: "claude-fable-5-2",
    provider: "anthropic",
    displayName: "Claude Fable 5.2",
    size: "flagship",
    standard: { inputPerM: 8, outputPerM: 40, cacheReadPerM: 0.2, cacheWritePerM: 10 },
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
    standard: { inputPerM: 4, outputPerM: 20, cacheReadPerM: 0.2, cacheWritePerM: 5 },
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
    standard: { inputPerM: 2, outputPerM: 10, cacheReadPerM: 0.1, cacheWritePerM: 2.5 },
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
    standard: { inputPerM: 0.1, outputPerM: 0.5, cacheReadPerM: 0.01, cacheWritePerM: 0.125 },
    longContext: {
      thresholdTokens: 100_000,
      inputPerM: 0.5,
      outputPerM: 2.5,
      cacheReadPerM: 0.05,
      cacheWritePerM: 0.625,
    },
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: ANTHROPIC,
    checkedOn: CHECKED,
  },

  // ---------- Google Gemini ----------
  {
    id: "gemini-3.1-pro-preview",
    provider: "google",
    displayName: "Gemini 3.1 Pro (preview)",
    size: "flagship",
    standard: { inputPerM: 2, outputPerM: 12, cacheReadPerM: 0.2, cacheWritePerM: 2 },
    longContext: {
      thresholdTokens: 200_000,
      inputPerM: 4,
      outputPerM: 18,
      cacheReadPerM: 0.4,
      cacheWritePerM: 4,
    },
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: GOOGLE,
    checkedOn: CHECKED,
    note: "Assumes implicit caching (no hourly storage fee). Explicit caches add storage per hour.",
  },
  {
    id: "gemini-3.5-flash",
    provider: "google",
    displayName: "Gemini 3.5 Flash",
    size: "mid",
    standard: { inputPerM: 1.5, outputPerM: 9, cacheReadPerM: 0.15, cacheWritePerM: 1.5 },
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: GOOGLE,
    checkedOn: CHECKED,
  },
  {
    id: "gemini-3.1-flash-lite",
    provider: "google",
    displayName: "Gemini 3.1 Flash-Lite",
    size: "small",
    standard: { inputPerM: 0.25, outputPerM: 1.5, cacheReadPerM: 0.025, cacheWritePerM: 0.25 },
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: GOOGLE,
    checkedOn: CHECKED,
  },

  // ---------- Mistral ----------
  {
    id: "mistral-large-4",
    provider: "mistral",
    displayName: "Mistral Large 4",
    size: "flagship",
    standard: { inputPerM: 0.7, outputPerM: 2.1, cacheReadPerM: 0.07, cacheWritePerM: 0.7 },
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
    standard: { inputPerM: 0.15, outputPerM: 0.6, cacheReadPerM: null, cacheWritePerM: null },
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
    standard: { inputPerM: 0.1, outputPerM: 0.1, cacheReadPerM: null, cacheWritePerM: null },
    batchMultiplier: 0.5,
    openWeight: false,
    sourceUrl: MISTRAL,
    checkedOn: CHECKED,
  },

  // ---------- DeepSeek (peak prices: the conservative case) ----------
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    displayName: "DeepSeek V4 Pro",
    size: "flagship",
    standard: { inputPerM: 1.32, outputPerM: 3.96, cacheReadPerM: 0.044, cacheWritePerM: 1.32 },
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
    standard: { inputPerM: 0.3, outputPerM: 1.2, cacheReadPerM: 0.006, cacheWritePerM: 0.3 },
    batchMultiplier: null,
    openWeight: false,
    sourceUrl: DEEPSEEK,
    checkedOn: CHECKED,
    note: "Peak rates. Off-peak is half price; no batch API listed.",
  },

  // ---------- Open-weight on a hosted provider (Groq) ----------
  {
    id: "openai/gpt-oss-120b",
    provider: "groq",
    displayName: "gpt-oss-120b on Groq",
    size: "flagship",
    standard: { inputPerM: 0.33, outputPerM: 0.71, cacheReadPerM: 0.165, cacheWritePerM: 0.33 },
    batchMultiplier: 0.5,
    openWeight: true,
    sourceUrl: GROQ,
    checkedOn: CHECKED,
    note: "Cached input is 50% off: https://console.groq.com/docs/prompt-caching. Batch 50% off: https://console.groq.com/docs/batch",
  },
  {
    id: "openai/gpt-oss-20b",
    provider: "groq",
    displayName: "gpt-oss-20b on Groq",
    size: "small",
    standard: { inputPerM: 0.17, outputPerM: 0.36, cacheReadPerM: 0.085, cacheWritePerM: 0.17 },
    batchMultiplier: 0.5,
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
