# TokenTrim

TokenTrim is a free calculator that shows engineering teams how much they overspend on LLM APIs and what to change. You describe your workload (or type it in plain English), and it shows the cheaper models that still meet your quality bar, the caching, batch and routing discounts you're missing, and the exact monthly and annual saving. It is built for founders and engineering leads whose API bill has grown faster than anyone has had time to look at it, and it is a lead-generation tool for Meterline, a (fictional) committed-capacity and routing provider.

**Live app:** _deployment link goes here once it is live_
**Demo video:** _link goes here_

<!-- Screenshots: add at least three to docs/screenshots/ and link them here:
     1. the workload form, 2. the report headline and lever chart, 3. the per-line breakdown. -->

## Quick start

Requirements: Node.js 24 and npm.

```bash
npm ci
npm run dev        # http://localhost:3000
```

Checks (the same ones CI runs on every push to `main`):

```bash
npm run lint
npx next typegen && npm run typecheck   # typegen creates Next.js route types first
npm test
```

### Environment variables

The calculator works with no environment variables at all. Only the plain-English intake needs a key; without one, the app tells the visitor the AI is off and they fill in the form by hand.

| Variable | Required | Default | What it does |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | For the plain-English intake | – | Server-side key for the intake call. Never sent to the browser. |
| `INTAKE_MODEL` | No | `claude-opus-5-5` | Model used to turn a description into workload lines. |
| `INTAKE_DAILY_BUDGET_USD` | No | `4` | Daily spend cap for the intake endpoint. Each call reserves its worst-case cost before running. |

Put them in `.env.local` for local development (it is git-ignored). Also set a spend limit on the API key's workspace in the Anthropic Console: the in-app cap is per server instance, so the workspace limit is the hard guarantee that a visitor can't run up more than $5 a day.

### Deploy

1. Import the GitHub repo at [vercel.com/new](https://vercel.com/new). Vercel detects Next.js; no build settings are needed.
2. Add the environment variables above under Project → Settings → Environment Variables.
3. Deploy. Every push to `main` redeploys.

## How it works

- **Cost engine** (`src/lib/engine/`): deterministic TypeScript, no AI. For each workload line it computes today's cost from list prices, then applies five levers in a fixed order: cheaper model → routing → prompt caching → batch → Meterline's assumed 20% committed-capacity discount. Each lever is measured on what the previous ones left, so savings add up exactly and nothing is counted twice.
- **Prices** (`src/lib/pricing/catalog.ts`): 19 models from OpenAI, Anthropic, Google, Mistral, DeepSeek and open-weight models on Groq. Every price traces to an official page in [PRICING_SOURCES.md](PRICING_SOURCES.md).
- **Quality tiers** (`src/lib/pricing/tiers.ts`): which models are good enough for which task, derived from one public benchmark per task type. Rules and scores are in [MODEL_TIERS.md](MODEL_TIERS.md).
- **Plain-English intake** (`src/lib/intake/`, `src/app/api/intake/`): the only place an LLM is used. It turns a description into form fields, validated against a schema, marks guessed values, and shows them for review before anything is calculated. Prompts are in [PROMPTS.md](PROMPTS.md).

## Decisions

1. **The maths is plain code, not an LLM.** Cost figures have to be exact, repeatable and auditable by an engineer who manages a budget. The LLM only reads free text into a form the user then checks, where a mistake is visible and cheap to fix.
2. **Levers are applied in a fixed order and each is measured on the remaining bill.** The alternative, computing each saving against the original bill, double-counts: caching savings on a model you are about to replace aren't real. The fixed order makes the per-lever chart add up to the total.
3. **Quality tiers come from one benchmark per task type with fixed thresholds.** Picking tiers by feel is impossible to defend; a single rule per column means anyone can re-derive a placement from the published score. The cost is that a benchmark can miss what a specific team cares about, which is why the report shows the top three options rather than one answer.
4. **Conservative pricing assumptions.** DeepSeek is priced at peak hours, 5% of cached tokens are billed as cache writes, routing moves at most 10–30% of traffic, and a setup saving under $50 a month is told it is already efficient. Overstating savings would get the tool dismissed the first time someone checks it against their invoice.
5. **No login, and the form lives in localStorage.** A visitor arriving from a tweet should see a number in under a minute. The form survives reloads without an account, and nothing leaves the browser until they choose to use the AI intake or save the report.

## Project files

| File | Contents |
|---|---|
| [BUILD_LOG.md](BUILD_LOG.md) | One entry per day of the build |
| [PRICING_SOURCES.md](PRICING_SOURCES.md) | Every price, its official URL and check date |
| [MODEL_TIERS.md](MODEL_TIERS.md) | Quality tiers, benchmark sources and judgment calls |
| [PROMPTS.md](PROMPTS.md) | The intake prompt and output schema |
