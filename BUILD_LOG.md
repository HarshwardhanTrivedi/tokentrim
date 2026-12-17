# Build log

One entry per day, written at the end of each day. Assumptions I made instead of asking questions are logged on the day I made them.

## Day 1 — 2026-12-16
**Hours worked:** 3
**Shipped today:** Nothing committed. Received the Round 1 brief on Internshala (late morning) and spent the day reading it and the evaluation rubric closely: the six MVP features, the required files and their formats, and the git-history rules. Noted the deadline: 22 December, 11:59 PM IST (release + 6 days).
**Learned:** The brief scores the documents and the git history as heavily as the app: commits must land on at least 5 distinct days, and this log is compared with them. With no commits today, exactly 5 commit days are left (17–21 Dec), so none of them can be skipped.
**Stuck on:** Nothing yet.
**Tomorrow:** Set up the Next.js project, write the price catalogue and the cost engine, then build the workload form.

## Day 2 — 2026-12-17
**Hours worked:** 4
**Shipped today:**
- Next.js 16 + TypeScript project with Vitest and Zod.
- Price catalogue: 18 models across OpenAI, Anthropic, Google, Mistral, DeepSeek and open-weight models on Groq, each with its pricing URL and check date (`PRICING_SOURCES.md`).
- Provisional quality tiers per task type (`src/lib/pricing/tiers.ts`).
- Deterministic cost engine: list-price cost, cheaper-model downgrade, routing, prompt caching, batch and the Meterline discount, applied in a fixed order so savings never double-count. 12 tests, including one proving the per-lever savings add up exactly to the total.
- Workload form: multiple lines, accepts "40k" / "1.5M" / "40,000", inline errors on the field that caused them, and persists across reloads via localStorage.
- Results: current vs optimised monthly spend, annual saving, a chart of savings per lever, and per line the recommended change, a one-sentence reason and the top three qualifying models. Setups saving under $50/month are told they are already efficient.
- 9 tests on the shared workload schema (21 total) and a GitHub Actions workflow running lint, type-check and tests on every push to `main`. First run is green.
- Used Claude Code (desktop app) to write and browser-test today's form, results and CI code. The engine and pricing catalogue were written earlier and committed together in one batch this morning, which is why those 7 commits share a timestamp.

**Learned:**
- In Next.js 16 a Client Component can't call `crypto.randomUUID()` or `Math.random()` while rendering, because the page is prerendered. IDs are now generated only in event handlers.
- Reading localStorage with `useSyncExternalStore` avoids the hydration mismatch you get from `useState` + `useEffect`: the server and first client render agree on the default, then the stored value swaps in.
- `LayoutProps` is a type Next.js generates, so a clean CI checkout fails `tsc` until `next typegen` runs. Added that step to CI.
- The 5-day rule reads commit dates (`%ad`), not push dates.

**Stuck on:**
- `git push` was rejected with a 403: Git on this machine was signed in to a different GitHub account. Fixed by setting the credential username for this repo only.
- Quality tiers have no benchmark sources yet, and DeepSeek and Groq have only two models each, while the brief asks for flagship, mid-tier and smallest per provider.

**Assumptions made today:**
- Meterline's committed-capacity discount is a flat 20% off list price, applied last to whatever spend remains (the brief says to assume this).
- Routing only applies when the user needs frontier quality; the share of "easy" requests routed to a small model is 10–30% depending on task type (`src/lib/engine/assumptions.ts`), kept conservative.
- 5% of cached-prefix tokens are billed as cache writes, the rest as reads; prefixes under 1,024 tokens get no caching saving.
- DeepSeek is priced at peak-hour rates, the conservative case.
- The report page is light-mode only for now, so screenshots look the same for everyone.

**Tomorrow:** Write `MODEL_TIERS.md` with a public source for every tier placement, add the missing DeepSeek and Groq models, re-check every price against the official pages, deploy to Vercel, and send interview requests to people who pay for LLM APIs.
