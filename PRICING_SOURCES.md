# Pricing sources

Every price in `src/lib/pricing/catalog.ts`, with the official page it comes from and the date it was checked. Prices are USD per 1M tokens. All prices were re-read from the official pages on 2026-12-18.

Rules the engine follows:
- **Batch:** every provider below that offers a batch API discounts it by 50% on all token types. DeepSeek lists no batch API, so batch savings are zero for DeepSeek models.
- **Caching + batch:** OpenAI, Anthropic, Google and Mistral show cached-input prices in their batch tables, so the engine stacks the two discounts. Groq says they don't stack, so batched Groq requests are billed at the uncached batch rate.
- **Cache writes:** the engine bills 5% of cached-prefix tokens at the write price and 95% at the read price (see `src/lib/engine/assumptions.ts`). Where a provider charges no write premium, write price = normal input price.
- **Minimum cacheable prefix:** 1,024 tokens. Shorter repeated prefixes get no caching saving.
- **Long prompts:** where a provider charges more above a prompt-length threshold, the engine switches the whole line to the higher band when its *average* input exceeds the threshold.

## OpenAI
- gpt-6.3-astra: input $8.00 / output $40.00 / cached input $0.40 (above 272K input: $16.00 / $60.00 / $0.80) — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- gpt-6.2-sol: input $2.00 / output $10.00 / cached input $0.10 (above 272K: $4.00 / $15.00 / $0.20) — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- gpt-6.1-terra: input $1.00 / output $5.00 / cached input $0.05 (above 272K: $2.00 / $7.50 / $0.10) — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- gpt-6-luna: input $0.10 / output $0.50 / cached input $0.01 (above 272K: $0.20 / $0.75 / $0.02) — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Prompt caching: 30-minute write $10.00 / $2.50 / $1.25 / $0.125 (Astra / Sol / Terra / Luna; 1.25x input), read as cached input above — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Batch: 50% off every rate, cached input included — https://developers.openai.com/api/docs/pricing (Batch/Flex tab) — checked 2026-12-18

## Anthropic
- Claude Fable 5.2: input $8 / output $40 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Claude Opus 5.5: input $4 / output $20 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Claude Sonnet 5.5: input $2 / output $10 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Claude Haiku 5.5: input $0.10 / output $0.50 for prompts up to 100K tokens; $0.50 / $2.50 above 100K — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Prompt caching (5-minute write / read): Fable 5.2 $10 / $0.20; Opus 5.5 $5 / $0.20; Sonnet 5.5 $2.50 / $0.10; Haiku 5.5 $0.125 / $0.01 (above 100K: $0.625 / $0.05) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Batch: 50% off, and it combines with prompt caching — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18

## Google (Gemini)
The pricing URL now redirects to https://aistudio.google.com/docs/pricing.
- gemini-4-carbon: input $4.00 / output $20.00 / context caching $0.20 — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- gemini-4-neon: input $3.00 / output $15.00 / context caching $0.15 — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- gemini-4-hydrogen: input $1.50 / output $7.50 / context caching $0.075 — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- gemini-3.5-flash-lite: input $0.30 / output $2.50 / context caching $0.03 — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Prompt caching: Gemini 4 models support implicit caching only, with no write premium today. From 2027-01-12, Gemini 4 cache writes cost 1.25x input; the catalogue will need updating then. Explicit caches on 3.5 Flash-Lite add a storage fee per hour, which the engine leaves out because it assumes implicit caching — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Batch: 50% off input, output and cached input (Batch tab on each model) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Removed on 2026-12-18: the earlier catalogue listed "Gemini 3.5 Flash" at $1.50 / $9.00, but no such text model is on Google's pricing page (that price belongs to a video model), and its flagship was Gemini 3.1 Pro *Preview* while Google now lists Gemini 4 Carbon as its most capable model.

## Mistral
- Mistral Large 4: input $0.70 / output $2.10 / cached input $0.07 — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- Mistral Small 4: input $0.15 / output $0.60 (no cached price listed) — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- Ministral 3 (3B): input $0.10 / output $0.10 (no cached price listed) — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- Batch: 50% off, cached input included (Batch tab: Large 4 $0.35 / $0.035 / $1.05) — https://docs.mistral.ai/inference/pricing — checked 2026-12-18

## DeepSeek
Peak-hour prices are used because they are the conservative case; off-peak is half price. DeepSeek's API offers only two models, so there is no mid-tier model to list.
- deepseek-v4-pro: input (cache miss) $1.32 / input (cache hit) $0.044 / output $3.96 — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-18
- deepseek-flash (V4.1 Flash): input (cache miss) $0.30 / input (cache hit) $0.006 / output $1.20 — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-18
- Batch: no batch API listed on the pricing page.

## Open-weight on a hosted provider: Groq
Groq has only two production models with a public price. Its Llama models are "contact sales", and Qwen3.8-27B is a preview model that Groq says not to use in production, so neither is listed.
- openai/gpt-oss-120b: input $0.33 / output $0.71 — https://console.groq.com/docs/models — checked 2026-12-18
- openai/gpt-oss-20b: input $0.17 / output $0.36 — https://console.groq.com/docs/models — checked 2026-12-18
- Prompt caching: 50% off cached input tokens — https://console.groq.com/docs/prompt-caching — checked 2026-12-18
- Batch: 50% off; does not stack with the caching discount — https://console.groq.com/docs/batch — checked 2026-12-18

## Meterline committed capacity
- Assumed flat 20% off list price, applied last. This is an assumption from the assignment brief, not a published price.
