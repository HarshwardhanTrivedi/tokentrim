# Pricing sources

Every price in `src/lib/pricing/catalog.ts`, with the official page it comes from and the date it was checked. Prices are USD per 1M tokens.

Rules the engine follows:
- **Batch:** every provider below that offers a batch API discounts it by 50% on all token types. DeepSeek lists no batch API, so batch savings are zero for DeepSeek models.
- **Cache writes:** the engine bills 5% of cached-prefix tokens at the write price and 95% at the read price (see `src/lib/engine/assumptions.ts`). Where a provider charges no write premium, write price = normal input price.
- **Minimum cacheable prefix:** 1,024 tokens. Shorter repeated prefixes get no caching saving.

## OpenAI
- gpt-6.3-astra: input $8.00 / output $40.00 / cached input $0.40 — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- gpt-6.2-sol: input $2.00 / output $10.00 / cached input $0.10 — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- gpt-6.1-terra: input $1.00 / output $5.00 / cached input $0.05 — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- gpt-6-luna: input $0.10 / output $0.50 / cached input $0.01 — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching: automatic, 1,024-token minimum, cache writes cost 1.25x input on GPT-5.6 and later (30-minute lifetime) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-17
- Batch: 50% off every rate — https://developers.openai.com/api/docs/pricing — checked 2026-12-17

## Anthropic
- Claude Fable 5.2: input $8 / output $40 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Claude Opus 5.5: input $4 / output $20 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Claude Sonnet 5.5: input $2 / output $10 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Claude Haiku 5.5: input $0.10 / output $0.50 for prompts up to 100K tokens; $0.50 / $2.50 above 100K — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Prompt caching (5-minute write / read): Fable 5.2 $10 / $0.20; Opus 5.5 $5 / $0.20; Sonnet 5.5 $2.50 / $0.10; Haiku 5.5 $0.125 / $0.01 (above 100K: $0.625 / $0.05) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Batch: 50% off — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17

## Google (Gemini)
- gemini-3.1-pro-preview: input $2.00 / output $12.00 up to 200K tokens; $4.00 / $18.00 above — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- gemini-3.5-flash: input $1.50 / output $9.00 — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- gemini-3.1-flash-lite: input $0.25 / output $1.50 (text) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Context caching (read): 3.1 Pro $0.20 (above 200K $0.40); 3.5 Flash $0.15; 3.1 Flash-Lite $0.025. Explicit caches also charge storage per hour, which the engine leaves out because it assumes implicit caching — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Batch: 50% off input and output — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17

## Mistral
- Mistral Large 4: input $0.70 / output $2.10 / cached input $0.07 — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Mistral Small 4: input $0.15 / output $0.60 (no cached price listed) — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Ministral 3 (3B): input $0.10 / output $0.10 (no cached price listed) — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Batch: 50% off — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-17

## DeepSeek
Peak-hour prices are used because they are the conservative case; off-peak is half price.
- deepseek-v4-pro: input (cache miss) $1.32 / input (cache hit) $0.044 / output $3.96 — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-17
- deepseek-flash (V4.1 Flash): input (cache miss) $0.30 / input (cache hit) $0.006 / output $1.20 — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-17
- Batch: no batch API listed on the pricing page.

## Open-weight on a hosted provider: Groq
- openai/gpt-oss-120b: input $0.33 / output $0.71 — https://console.groq.com/docs/models — checked 2026-12-17
- openai/gpt-oss-20b: input $0.17 / output $0.36 — https://console.groq.com/docs/models — checked 2026-12-17
- Prompt caching: 50% off cached input tokens on gpt-oss models — https://console.groq.com/docs/prompt-caching — checked 2026-12-17
- Batch: 50% off, 24-hour to 7-day window — https://console.groq.com/docs/batch — checked 2026-12-17
- Note: Groq's Llama models are listed as "contact sales" with no public price, so the open-weight line uses gpt-oss.

## Meterline committed capacity
- Assumed flat 20% off list price, applied last. This is an assumption from the assignment brief, not a published price.
