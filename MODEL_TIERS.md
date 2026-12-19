# Model quality tiers

The engine only recommends a cheaper model if its tier for the line's task type meets the user's quality bar:

| Quality requirement | Accepts |
|---|---|
| Must stay frontier | Tier 1 |
| Good enough is fine | Tier 1 or 2 |
| Cheapest that works | Tier 1, 2 or 3 |

**Tier 1** = frontier for this task. **Tier 2** = solid. **Tier 3** = fine for simple cases. **—** = not recommended for this task.

The table lives in `src/lib/pricing/tiers.ts`. A test checks that every priced model has a row.

## Sources

All checked on 2026-12-18.

| Source | What it measures | URL |
|---|---|---|
| LMArena Text (now arena.ai) | Human preference in head-to-head chats, Elo-style score | https://arena.ai/leaderboard/text |
| Artificial Analysis Intelligence Index (II) | Composite of 10+ evaluations | https://artificialanalysis.ai/leaderboards/models |
| AA-LCR v1.1 | Reasoning over long provided documents | same page, expanded columns |
| AA-Omniscience Non-Hallucination Rate (NH) | How often a model avoids making things up when it doesn't know | same page |
| Terminal-Bench 4.1 (TB) | Agentic coding and terminal use | same page |
| LiveCodeBench (LCB) | Competitive-programming code generation | same page |
| GDPval-AA v2.1 Elo (GDP) | Agentic real-world work tasks | same page |
| IFBench | Instruction following | same page |

## One rule per task type

The rule is fixed per column, so a placement can be re-derived from the scores rather than argued about.

| Task type | Primary benchmark | Tier 1 | Tier 2 | Tier 3 | Fallback when the primary score is missing |
|---|---|---|---|---|---|
| Chat | LMArena Text | ≥ 1,490 | 1,450–1,489 | 1,400–1,449 | none: no score means not recommended |
| Classification / extraction | AA Intelligence Index | ≥ 47 | 24–46 | — | IFBench ≥ 55 → tier 2; 25–55 → tier 3 |
| Summarisation | AA-LCR | ≥ 80% | 70–79% | 25–69% | II ≥ 47 → tier 1; 24–46 → tier 2 |
| Code | Terminal-Bench 4.1 | ≥ 59% | 45–58% | 20–44% | LiveCodeBench ≥ 60% → tier 3 (no agentic-coding evidence) |
| RAG / Q&A | Summarisation tier, then one tier lower for each red flag: NH < 30% (makes things up), II < 30 | | | | |
| Agentic | GDPval-AA Elo | ≥ 1,700 | 1,400–1,699 | 900–1,399 | Terminal-Bench thresholds above. Capped at tier 3 when TB < 20%: a model that can't drive tools shouldn't run multi-step jobs |

Classification is the easiest task, so its bar is the lowest: a model with a middling general index still classifies tickets well.

## The scores behind every placement

"–" means the source has no score for that model.

| Model | Arena | II | AA-LCR | NH | TB 4.1 | GDP | Other |
|---|---|---|---|---|---|---|---|
| GPT-6.3 Astra | 1,550 | 61 | – | 36% | 66.2% | – | |
| GPT-6.2 Sol | 1,465 | 54 | – | 45% | 60.1% | 1,549 | |
| GPT-6.1 Terra | 1,475 | 47 | 82.7% | 66% | 56.6% | 1,476 | |
| GPT-6 Luna | 1,441 | 24 | 83.3% | 21% | 12.6% | 1,446 | |
| Claude Fable 5.2 | 1,507 | 62 | 83.3% | 41% | 61.6% | 1,833 | |
| Claude Opus 5.5 | 1,504 | 55 | 84.7% | 50% | 59.1% | 1,866 | |
| Claude Sonnet 5.5 | 1,473 | 52 | 82.7% | 57% | 65.2% | 1,838 | |
| Claude Haiku 5.5 | 1,422 | 34 | 82.7% | 66% | 33.3% | 1,629 | |
| Gemini 4 Carbon | 1,527 | 55 | – | 89% | 66.2% | 1,733 | |
| Gemini 4 Neon | 1,514 | 59 | – | 86% | 65.2% | – | |
| Gemini 4 Hydrogen | 1,494 | 50 | – | 92% | 55.1% | – | |
| Gemini 3.5 Flash-Lite | 1,455 | – | 76.0% | 73% | 1.0% | 997 | GPQA 83.8% |
| Mistral Large 4 | 1,423 | 24 | – | 72% | 24.7% | – | |
| Mistral Small 4 | – | – | 28.3% | – | – | – | IFBench 32.8% |
| Ministral 3 (3B) | – | – | 17.0% | – | 0.0% | 39 | IFBench 26.8%, LCB 24.7% |
| DeepSeek V4 Pro | 1,458 | – | 80.3% | 6% | 14.1% | 1,459 | GPQA 92.8% |
| DeepSeek Flash (V4.1) | 1,436 | 38 | – | 36% | 53.0% | – | |
| gpt-oss-120b | 1,352 | – | 46.0% | – | – | 182 | IFBench 58.3%, LCB 70.7% |
| gpt-oss-20b | 1,317 | – | 31.0% | – | – | – | IFBench 57.8%, LCB 65.2% |

## Resulting tiers

| Model | Chat | Classification | Summarisation | Code | RAG | Agentic |
|---|---|---|---|---|---|---|
| GPT-6.3 Astra | 1 | 1 | 1 | 1 | 1 | 1 |
| GPT-6.2 Sol | 2 | 1 | 1 | 1 | 1 | 2 |
| GPT-6.1 Terra | 2 | 1 | 1 | 2 | 1 | 2 |
| GPT-6 Luna | 3 | 2 | 1 | — | 3 | 3 |
| Claude Fable 5.2 | 1 | 1 | 1 | 1 | 1 | 1 |
| Claude Opus 5.5 | 1 | 1 | 1 | 1 | 1 | 1 |
| Claude Sonnet 5.5 | 2 | 1 | 1 | 1 | 1 | 1 |
| Claude Haiku 5.5 | 3 | 2 | 1 | 3 | 1 | 2 |
| Gemini 4 Carbon | 1 | 1 | 1 | 1 | 1 | 1 |
| Gemini 4 Neon | 1 | 1 | 1 | 1 | 1 | 1 |
| Gemini 4 Hydrogen | 1 | 1 | 1 | 2 | 1 | 2 |
| Gemini 3.5 Flash-Lite | 2 | 2 | 2 | — | 2 | 3 |
| Mistral Large 4 | 3 | 2 | 2 | 3 | 3 | 3 |
| Mistral Small 4 | — | 3 | 3 | — | 3 | — |
| Ministral 3 (3B) | — | 3 | — | — | — | — |
| DeepSeek V4 Pro | 2 | 1 | 1 | — | 2 | 3 |
| DeepSeek Flash (V4.1) | 3 | 2 | 2 | 2 | 2 | 2 |
| gpt-oss-120b on Groq | — | 2 | 3 | 3 | 3 | — |
| gpt-oss-20b on Groq | — | 2 | 3 | 3 | 3 | — |

## Where I had to use judgment

- **Scores are not comparable across providers' "effort" settings.** Artificial Analysis and LMArena test each model at a reasoning effort (Max, High, xHigh). I used each model's best listed score. A team running the same model at low effort will get somewhat less than the tier suggests.
- **DeepSeek V4 Pro, classification tier 1.** It has no Intelligence Index score. I placed it next to GPT-6.1 Terra because their GDPval (1,459 vs 1,476) and Arena (1,458 vs 1,475) scores are close, and its GPQA (92.8%) is among the highest listed.
- **DeepSeek V4 Pro, not recommended for code.** It scores 14.1% on Terminal-Bench 4.1, below the 20% floor, despite strong reasoning scores. I treated agentic coding as what most teams mean by "code generation" today.
- **Gemini 3.5 Flash-Lite, classification tier 2.** No Intelligence Index score; placed on its Arena score (1,455, in line with tier-2 chat models) and GPQA (83.8%).
- **Summarisation trusts AA-LCR alone.** That is why GPT-6 Luna and Claude Haiku 5.5 reach tier 1: both score above 80% on long-document reasoning. Hallucination rate is left to RAG, because AA-Omniscience measures closed-book knowledge, which matters when a model answers questions and less when it condenses a document it was given.
- **gpt-oss-120b and 20b are not recommended for chat.** They score 1,352 and 1,317 on Arena; the next-lowest model with an Arena score, Claude Haiku 5.5, has 1,422. Their instruction-following scores (IFBench about 58%) still make them reasonable classifiers.
- **Mistral Small 4 and Ministral 3B** have no Arena or Intelligence Index score. Their low IFBench and AA-LCR results limit them to simple classification and short summaries.
- **The thresholds are mine.** They are set at natural gaps in the current scores (for example, Arena scores cluster above 1,490 and again around 1,450–1,475). When scores shift, the thresholds stay and the tiers are recomputed from the new numbers.
