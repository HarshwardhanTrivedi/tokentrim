# Dev log

The brief asks for `BUILD_LOG.md` and the submission form asks for `DEVLOG.md`, so the same daily entries are in both files. [BUILD_LOG.md](BUILD_LOG.md) is the original.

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

## Day 3 — 2026-12-18
**Hours worked:** 3
**Shipped today:**
- Plain-English intake, pushed at 02:19 in one batch (6 commits, which is why they share a timestamp): `POST /api/intake` calls an LLM with structured output, validates the answer against a Zod schema, marks guessed fields, and shows the lines for review before any cost is calculated. If the call fails, times out or returns bad data, the manual form keeps working. Per-IP rate limit (4/minute, 25/day), 2,000-character input cap, and a daily spend cap that reserves each call's worst-case cost. Prompt and schema in `PROMPTS.md`.
- Re-checked every price on the official pages, using Claude Code to read them. Three real errors fixed:
  - Google: "Gemini 3.5 Flash" is not a text model on Google's pricing page (its $1.50 / $9 price belongs to a video model), and the flagship was an older preview. Replaced with Gemini 4 Carbon, Gemini 4 Neon, Gemini 4 Hydrogen and Gemini 3.5 Flash-Lite.
  - OpenAI: above 272K input tokens the whole request is billed at "Long" rates (Astra $16 / $60 instead of $8 / $40). Added to the catalogue.
  - Groq: its caching and batch discounts don't stack. The engine was stacking them for every provider; it now has a per-model flag.
- Quality tiers re-derived from public benchmarks: one rule per task type (LMArena Text for chat; Artificial Analysis Intelligence Index, AA-LCR, Terminal-Bench 4.1 and GDPval-AA for the rest), with every score and judgment call in `MODEL_TIERS.md`.
- README rewritten: what the app is, quick start, environment variables, deployment and five decisions.
- Tests up to 37: OpenAI long-context switch, Groq's non-stacking discounts, catalogue/tier consistency, plus the intake tests.

**Learned:**
- gpt-oss-120b was rated tier 2 for chat and tier 1 for classification on a hunch. On Arena it scores 1,352, 70 points below the next-lowest model in the catalogue that has a score, and that one rating was producing a 98% "saving" for a GPT-6.3 Astra chatbot. The same workload now recommends Gemini 3.5 Flash-Lite, which Arena supports.
- Leaderboards test each model at its highest reasoning effort, so the tiers describe a model's best case. I note this in `MODEL_TIERS.md` rather than pretend the scores are exact.
- With `core.autocrlf` on, Git checks Markdown out with CRLF line endings on Windows, so the `PROMPTS.md` drift test failed locally while passing in CI. The test now normalises line endings.

**Stuck on:**
- DeepSeek's API offers only two models, and Groq has only two production models with a public price, so neither has a mid-tier model. Documented in `PRICING_SOURCES.md` instead of adding a model that doesn't exist.
- The intake defaults to Claude Opus 5.5 with a 4,000-token output limit, about $0.09 worst case per call, so the $4/day cap covers only around 45 uses a day. Needs a decision on a cheaper default.

**Assumptions made today:**
- Each task type is judged by one benchmark with fixed thresholds set at natural gaps in today's scores (`MODEL_TIERS.md`). Where the main score is missing, a named fallback benchmark is used.
- Gemini cache writes cost the normal input price until 2027-01-12, when Google adds a 1.25x premium for Gemini 4; the catalogue will need updating then.
- When a line's average prompt is above a long-context threshold, the whole line is priced at the long rate.

**Tomorrow:** Deploy to Vercel. Build lead capture: email form after the report, stored in a real database, with a transactional email linking to the report. Then the shareable report URL with email and company stripped out, and a generated Open Graph image showing the saving.

## Day 4 — 2026-12-19
**Hours worked:** 3
**Shipped today:**
- Storage: a Postgres schema (`db/schema.sql`) with separate tables for reports and leads, set up with `npm run db:setup`. The browser sends only inputs; the server works out the savings it stores.
- Lead capture: email with optional company, role and monthly spend band. Setups with little to save get "Tell me when prices drop for my stack" instead. The lead is saved before the email is tried, so a mail failure doesn't lose it.
- Report email through Resend, with a link to the report and nothing the visitor typed.
- Public report page at `/r/<id>` with a generated Open Graph image showing the annual saving, X card tags, share buttons and a "Check your own bill" button.
- Abuse protection stored in Postgres: per-IP limits on all three endpoints, three emails a day per address, a honeypot field and request size limits.
- Tests up to 48. The storage tests run the real schema on an in-process Postgres (PGlite).
- Used Claude Code to write and browser-test today's code.

**Learned:**
- The $5/day AI cap from Day 3 wasn't a real cap: each server instance counted its own spend, and the API client could retry a call that had been budgeted once. It is now one database row updated in a single atomic statement, with retries off. A test sends ten calls at once against a budget for four, and four get through.
- Names typed for each workload are free text and can contain a customer's name, so removing only the email and company wouldn't make a report anonymous. The public page shows "Workload 1" instead.

**Stuck on:**
- The email and the AI intake haven't run against the real services yet, because there are no Resend or Anthropic keys. Their failure paths are tested; success isn't.
- Not deployed yet, so there are no Lighthouse scores.
- Yesterday's entry and `MODEL_TIERS.md` said gpt-oss-120b was about 100 points below every other model on Arena. The gap to the next one is 70. Corrected in both.

**Assumptions made today:**
- A shared report is recalculated from its saved inputs on each view, so it follows price updates instead of freezing the numbers from the day it was made.
- Shared reports are hidden from search engines (`noindex`), since they show someone's usage. Link previews still work.
- Price-drop signups are stored, but sending those alerts is manual for now.
- The intake now defaults to Claude Haiku 5.5 instead of Opus 5.5: reading a short description is simple extraction, and the daily budget now covers about 1,900 calls instead of about 45. Its quality still needs checking with a real key.

**Tomorrow:** Deploy with a hosted database and keys, test the intake and the email for real, run Lighthouse and an accessibility pass, and start on the remaining documents.

## Day 5 — 2026-12-20
**Hours worked:** 3
**Shipped today:**
- Documents: `ARCHITECTURE.md`, `TESTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md` and `LANDING_COPY.md`.
- FAQ on the landing page, a shorter subheadline, and four screenshots in the README.
- Engine fix: when two models cost the same, the report now stays with the provider the team already uses. Tests up to 49.
- First deployment, on Vercel: https://tokentrim-seven-lovat.vercel.app
- Lighthouse on the live site (mobile): Accessibility 100 and Best Practices 100, but Performance moved between 75 and 91 over seven runs. The report code now loads only when someone calculates, and an unused font is gone. The new build scored 100 in four runs on the live site, with my laptop running at full speed.
- Moved the AI intake from Claude to gpt-oss-120b on Groq so the whole project runs on free plans. Groq's free plan needs no card, so there is nothing a visitor could run up.
- Ran the AI intake on real descriptions for the first time and fixed what it got wrong (`PROMPTS.md` has the before and after). Tests up to 56.
- Used Claude Code for the code, the checks and drafting the documents.

**Learned:**
- Trying a realistic three-workload example found a bug the tests had missed. A team tagging tickets with Claude Sonnet was told to switch to GPT-6 Luna, although Claude Haiku 5.5 has identical prices. The saving was right but the advice was bad, because changing provider has a cost the engine doesn't price.
- The intake read "we spend $8k a month on Opus" as 2,000 small calls, about $16 a month. Asking the model to do the maths was the wrong fix: it now only reports the bill, and the price code works out the rest.
- Lighthouse scores depend heavily on the computer running it. The same build scored 81 and 91 a minute apart, so I compare runs at a similar machine speed and don't trust a single number.
- Working out the unit economics showed a tension in the product: the more we cut a customer's bill, the less Meterline earns from them. The best leads are teams whose volume is still growing.

**Stuck on:**
- My first drafts of `GTM.md` and `UNIT_ECONOMICS.md` disagreed: one expected about 45 reports from a community launch, the other 500. I redid the economics with the lower figure, which makes communities the weakest channel.
- The live site has no database or email key yet, so share links and email still haven't run against the real services.
- My first push after deploying didn't reach the live site. Importing by link had made Vercel create a private copy of the repo and deploy from that. I connected Vercel to the real repo and renamed it from `Credex` to `tokentrim`.

**Assumptions made today:**
- Meterline buys capacity at 30% off list and sells it at 20% off, customers stay 24 months, and my time costs $60 an hour (`UNIT_ECONOMICS.md`).

**Tomorrow:** Add a hosted database and email, test both on the live site, write `RETRO.md` and `CUSTOMER_CONVERSATIONS.md`, and record the demo video.

## Day 6 — 2026-12-21
**Hours worked:** 3
**Shipped today:**
- A Postgres database on Neon's free plan, added through Vercel. Share links now work on the live site.
- Report emails through a Gmail account with an app password, which is free and can send to anyone. Resend stays as the fallback. I sent myself a report from the live site and it reached the inbox with the right numbers and a working link.
- `.env.example`, listing every setting the app reads.
- `CUSTOMER_CONVERSATIONS.md`, with notes from three conversations (17, 19 and 21 Dec).
- "What if your usage grows?" on the report, built from the third conversation. It shows the bill at 2× to 10× today's volume, with and without the changes. Tests up to 61.
- A new look for the landing page. The hero is a till receipt, worked out by the real engine, that prints, gets snipped and shows the yearly saving. Below it are a ticker of every model's price, steps joined by a cut line, a section on the four ways a bill gets smaller (figures counted from the price list), and a dark footer. Lighthouse still gives 100 for Performance, Accessibility and Best Practices.
- A first draft of `RETRO.md`.
- Used Claude Code for the code, the checks and drafting the documents.

**Learned:**
- Lighthouse checks contrast while animations are still running. Text that faded in was measured half transparent, and Accessibility fell to 96. The receipt now types out its lines with a clip instead, so the text always has full contrast.
- I named a CSS animation `spin`. Tailwind already has one with that name, so instead of turning the border it rotated the whole input box.
- A conversation can change the plan the same day. R.M.'s team expects its usage to grow, and the report had no way to show that until today.

**Stuck on:**
- Creating the tables in Vercel's SQL editor failed with "cannot insert multiple commands into a prepared statement", and Read-only was ticked. I unticked it and ran the four `CREATE TABLE` statements one at a time.
- The redeploy dialog sat on a spinner for minutes. I cancelled it and pushed a small commit, which deployed with the new settings.
- Google's App passwords page isn't in the account menu. I found it by going to myaccount.google.com/apppasswords directly.

**Assumptions made today:**
- The growth view only scales the number of requests and keeps today's list prices. It ignores volume discounts, and the report says so.
- Gmail's daily sending limit is enough for the number of reports we expect at launch.

**Tomorrow:** Finish `RETRO.md`, record the demo video, reread `GTM.md` and `UNIT_ECONOMICS.md` for the interview, and submit the form.
