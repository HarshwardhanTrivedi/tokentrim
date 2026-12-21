# Architecture

TokenTrim is one Next.js app: a page, three small API routes, a public report page and a Postgres database. The cost engine is a plain TypeScript library that runs in the browser for the form and on the server for anything saved.

## System diagram

```mermaid
flowchart LR
  subgraph Browser
    Intake[Plain-English box]
    Form[Workload form<br/>localStorage]
    EngineB[Cost engine]
    Report[Report]
  end

  subgraph Server["Next.js on Vercel"]
    ApiIntake["POST /api/intake"]
    ApiReports["POST /api/reports"]
    ApiLeads["POST /api/leads"]
    Public["/r/:id page and share image"]
    EngineS[Cost engine]
  end

  Groq[Groq API]
  Mail[Gmail]
  DB[("Postgres<br/>reports, leads,<br/>rate_limits, llm_spend")]

  Intake -- text --> ApiIntake
  ApiIntake <-- structured JSON --> Groq
  ApiIntake -- draft lines to review --> Form
  Form --> EngineB --> Report
  Report -- inputs only --> ApiReports
  Report -- email, company, role --> ApiLeads
  ApiLeads -- report link --> Mail
  ApiReports --> EngineS
  ApiLeads --> EngineS
  Public --> EngineS
  ApiIntake <-- limits and budget --> DB
  ApiReports --> DB
  ApiLeads --> DB
  DB --> Public
```

## From plain English to a report

1. The visitor describes their usage. The browser sends the text (at most 2,000 characters) to `/api/intake`.
2. The route checks the per-IP limit, then reserves the call's worst-case cost against the daily budget. If either check fails, no call is made.
3. The model (gpt-oss-120b on Groq) returns JSON constrained by a schema. Model IDs are an enum built from our price catalogue, so it can't name a model we have no price for.
4. The answer is validated again in our own code (`interpretIntake`). A bad shape rejects the whole answer. An out-of-range number is kept and flagged, so the visitor sees the misread instead of a silently corrected value.
5. The visitor reviews the lines, with guessed fields marked, and chooses to use them. They land in the same form a person would fill in by hand.
6. Pressing Calculate runs the engine in the browser. No network call is involved, so the result is instant and works with the AI and the database switched off.
7. Only if the visitor asks for a link or an email do the inputs go to the server, which checks them again and **recalculates the savings itself**. It never trusts a savings figure from the browser.

## The cost engine

Each workload line goes through five levers in a fixed order. Each lever is measured on the bill the previous ones left, which is what stops double-counting.

| Order | Lever | Why it comes here |
|---|---|---|
| 1 | Cheaper model | It changes every price that follows. Caching savings on a model being replaced aren't real. |
| 2 | Routing | Splits traffic between two models. Only used when the visitor needs frontier quality; otherwise step 1 has already moved everything. |
| 3 | Prompt caching | Priced at the rates of the models chosen in 1 and 2. |
| 4 | Batch | Discounts the share that can wait. Whether it stacks with caching depends on the provider (it doesn't on Groq). |
| 5 | Meterline's committed capacity | A flat 20% off whatever is left, so it never takes credit for the other levers. |

The last test of that claim is arithmetic: the five savings must add up exactly to today's cost minus the new cost, for every sample workload.

## Why this stack

- **Next.js (React, TypeScript).** The product needs a fast static landing page, a few server routes that hide keys, and server-rendered pages with per-report share images. Next.js covers all three in one deployment. The landing page is fully static; only the reports and API routes run on demand.
- **TypeScript with Zod at every boundary.** The same schema checks the form, the AI's answer, saved reports and old localStorage data. One definition means they can't disagree.
- **Postgres with plain SQL.** Four small tables and eight queries don't justify an ORM. Plain Postgres also keeps the host replaceable, and it lets tests run the production schema on an in-process Postgres (PGlite) with no mocks.
- **Groq for the AI step.** Its free plan needs no card, so a visitor can't run up a bill at all, and gpt-oss-120b enforces our JSON schema while it writes. The price is a limit of 100 calls a day and 8,000 tokens a minute. Past that the visitor is sent to the form.
- **Groq over plain HTTPS.** It is a single POST, so there's no SDK.
- **Email through a Gmail account.** Resend's free plan only delivers to your own address until you verify a domain, and a domain costs money. Gmail with an app password is free and reaches anyone, at the price of a gmail.com sender and Google's daily sending limit. Resend still works if `GMAIL_USER` is unset.

## Keeping LLM cost and latency bounded

- One call site, used only to read text. The engine, recommendations and reasons are ordinary code.
- Low reasoning effort, at most 3,000 output tokens, a 25-second timeout and no automatic retries. The largest possible request is about 5,900 tokens, which fits Groq's free limit of 8,000 a minute.
- On Groq's free plan with no card, nothing can be billed. The cap below is for the day someone switches to a paid plan.
- **Reserve, then settle.** Before a call, its worst-case cost at paid prices (about $0.003) is added to today's row in `llm_spend` by one atomic SQL statement that refuses to pass the cap. Afterwards the row is corrected to the real cost. Calls arriving together can't each see the same free budget, even on different servers.
- The cap defaults to $4 and the code never accepts more than $5.
- If the database can't be reached, the call is refused rather than made uncounted.
- When the cap is hit, the box says so and points to the form. Nothing else stops working.

## Privacy and abuse

- Email, company and role live in `leads`. The public page reads only `reports`, so a bug there can't expose an email.
- Names typed for workloads are free text and may contain a customer's name, so the public page replaces them with "Workload 1".
- Report IDs are 72 random bits, and report pages ask search engines not to index them.
- Report emails contain only our own wording and our own link. Nothing the visitor typed is included, so the form can't be used to send someone else's message.
- Rate-limit keys are hashed, so raw IPs aren't stored.

## What I'd change for 10,000 reports a day

Today's design would carry the load: 10,000 a day is about one every 9 seconds on average, and calculating happens in the visitor's browser. The weak points show up in this order:

1. **Email inside the request.** A slow mail provider would hold the visitor's request open. I'd save the lead, put the email on a queue, and let a worker send it with retries.
2. **The AI allowance.** This breaks first in practice: the free plan stops at 100 calls a day. At paid prices, 10,000 worst-case intakes cost about $29 a day, over the $5 cap. I'd cache answers for identical text, move to a paid plan, and raise the cap on purpose, with an alert at 80%.
3. **Rate limits in Postgres.** Every request writes a counter row. I'd move the counters to Redis and keep Postgres for data worth keeping.
4. **Report pages after a viral post.** Each view reads the database and recalculates. Reports only change when prices do, so I'd cache the page and image by report ID and clear them on a price update.
5. **Connections.** Many server instances each opening connections is how small Postgres plans fail, so the pooled connection string becomes mandatory.

I'd also save the catalogue version with each report. Today a shared report follows the latest prices, which is simple, but at volume people will ask why a number in last month's email changed.
