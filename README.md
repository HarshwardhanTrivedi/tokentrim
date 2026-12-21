# TokenTrim

TokenTrim is a free calculator that shows engineering teams how much they overspend on LLM APIs and what to change. You describe your workload (or type it in plain English), and it shows the cheaper models that still meet your quality bar, the caching, batch and routing discounts you're missing, and the exact monthly and annual saving. It is built for founders and engineering leads whose API bill has grown faster than anyone has had time to look at it, and it is a lead-generation tool for Meterline, a (fictional) committed-capacity and routing provider.

**Live app:** https://tokentrim-seven-lovat.vercel.app
**Demo video (1:48, 1080p, silent, with captions):** https://tokentrim-seven-lovat.vercel.app/demo.mp4

## Screenshots

**The landing page: the example bill, trimmed by the calculator**

![Dark landing page with a printed receipt showing a $1,520 bill cut to $39.56, and a ticker of model prices](docs/screenshots/landing.jpg)

**Describe your usage, or fill in the form**

![Three steps joined by a cut line, above the plain-English box](docs/screenshots/form.jpg)

**See what you'd save, and which change saves it**

![Report with monthly spend, annual saving and a chart of savings by lever](docs/screenshots/report.jpg)

**See the bill if your usage grows**

![The same workloads at three times today's volume, with and without the changes](docs/screenshots/growth.jpg)

**Check the recommendation for each workload**

![Recommended model, reason and top three options](docs/screenshots/line-by-line.jpg)

**The four ways a bill gets smaller, with figures from the price list**

![Cards for a cheaper model, routing, prompt caching and the batch API](docs/screenshots/savings.jpg)

**Share it without your company details**

![Public report page with a button to check your own bill](docs/screenshots/shared-report.jpg)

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

The calculator works with no environment variables at all. Each feature below switches on when its variables are set; without them, the app tells the visitor that part is off.

| Variable | Required | Default | What it does |
|---|---|---|---|
| `GROQ_API_KEY` | For the plain-English intake | – | Free key from console.groq.com, no card needed. Used only on the server, never sent to the browser. |
| `INTAKE_MODEL` | No | `openai/gpt-oss-120b` | Model used to turn a description into workload lines. |
| `INTAKE_DAILY_BUDGET_USD` | No | `4` | Daily spend cap for the intake endpoint. Each call reserves its worst-case cost before running. |
| `DATABASE_URL` | For saving, sharing and leads | – | Any Postgres (Neon, Supabase, your own). Also makes rate limits and the AI budget shared across servers. |
| `GMAIL_USER` | For report emails | – | A Gmail address used only to send reports. Free, and reaches any address. |
| `GMAIL_APP_PASSWORD` | With `GMAIL_USER` | – | A 16-letter app password from that Google account (needs 2-Step Verification), not its normal password. |
| `RESEND_API_KEY` | Instead of Gmail | – | Without it, leads are still saved and the visitor is told the email didn't send. |
| `EMAIL_FROM` | With Resend, for emailing anyone but yourself | `TokenTrim <onboarding@resend.dev>` | Sender address on a domain verified in Resend. The default only delivers to your own Resend account address. |
| `SITE_URL` | No | Vercel's production URL | Base address for report links and share previews. |

Put them in `.env.local` for local development (it is git-ignored). Every service used here has a free plan that is enough to run the app.

### Database

Create the tables once per database (safe to repeat):

```bash
npm run db:setup
```

To develop without a hosted database, run a local Postgres in a second terminal with `npm run db:dev` and put this in `.env.local` before `npm run db:setup`:

```
DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5433/postgres
```

### Abuse protection

| Endpoint | Per IP | Input limit | Other |
|---|---|---|---|
| `POST /api/intake` | 4 a minute, 25 a day | 2,000 characters | Daily spend cap, never above $5. Groq's free plan also stops at 100 calls a day |
| `POST /api/reports` | 5 a minute, 50 a day | 8 KB, 10 lines | |
| `POST /api/leads` | 3 a minute, 20 a day | 2 KB | 3 emails a day per address, honeypot field |

When the spend cap is hit, the intake pauses until midnight UTC and the visitor is pointed to the form. IPs and email addresses used for rate limiting are stored only as hashes; counters older than two days are deleted when the next lead comes in.

### Deploy

1. Import the GitHub repo at [vercel.com/new](https://vercel.com/new). Vercel detects Next.js; no build settings are needed.
2. Add the environment variables above under Project → Settings → Environment Variables, and run `npm run db:setup` against the production database.
3. Deploy. Every push to `main` redeploys.

## How it works

- **Cost engine** (`src/lib/engine/`): deterministic TypeScript, no AI. For each workload line it computes today's cost from list prices, then applies five levers in a fixed order: cheaper model → routing → prompt caching → batch → Meterline's assumed 20% committed-capacity discount. Each lever is measured on what the previous ones left, so savings add up exactly and nothing is counted twice.
- **Prices** (`src/lib/pricing/catalog.ts`): 19 models from OpenAI, Anthropic, Google, Mistral, DeepSeek and open-weight models on Groq. Every price traces to an official page in [PRICING_SOURCES.md](PRICING_SOURCES.md).
- **Quality tiers** (`src/lib/pricing/tiers.ts`): which models are good enough for which task, derived from one public benchmark per task type. Rules and scores are in [MODEL_TIERS.md](MODEL_TIERS.md).
- **Plain-English intake** (`src/lib/intake/`, `src/app/api/intake/`): the only place an LLM is used. It turns a description into form fields, validated against a schema, marks guessed values, and shows them for review before anything is calculated. Prompts are in [PROMPTS.md](PROMPTS.md).

- **Saved reports and leads** (`src/lib/reports/`, `db/schema.sql`): the server stores the inputs and recalculates the savings itself. Email and company live in a separate table, and the public page at `/r/<id>` replaces the names typed for each workload, so it shows only models, volumes and savings. Each report has its own Open Graph image.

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
| [ARCHITECTURE.md](ARCHITECTURE.md) | System diagram, data flow, cost limits and scaling plan |
| [TESTS.md](TESTS.md) | Every automated test and how to run it |
| [GTM.md](GTM.md) | Who it's for and how to reach the first 100 users |
| [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) | Customer value, acquisition cost and the path to $1M ARR |
| [METRICS.md](METRICS.md) | North Star metric and what drives it |
| [LANDING_COPY.md](LANDING_COPY.md) | Landing page copy and FAQ |
