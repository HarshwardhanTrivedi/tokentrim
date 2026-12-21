# Retro

## 1. The hardest bug: the live site stopped updating

On 20 December I deployed TokenTrim to Vercel, then pushed a performance fix the same night. GitHub took the push and CI went green, but the live site didn't change.

My first guess was caching. I waited a few minutes and reloaded, and the page was still old. To be sure I wasn't just looking at a cached copy, I needed something that could only differ between the two versions. The fix had removed an unused font, so the new build loads one font file and the old one loads two. The live page still loaded two, and its `Age` header said the HTML had been served for 762 seconds. So Vercel really was still serving the old build.

Next I checked whether Vercel had seen the push at all. On GitHub, the commits had no deployment entries and no status checks from Vercel, which there would be if Vercel were watching the repo. That moved the problem away from the code and onto the connection between the two.

The answer was in Vercel's Settings, under Git. The project was connected to `HarshwardhanTrivedi/tokentrim`, not to `Credex`, where I was pushing. When I imported the project by pasting the repo link, Vercel had created a private copy of the repo under a new name and was deploying from that copy. Every push I made went to a repo Vercel wasn't watching.

The fix had two parts. I renamed the private copy to get it out of the way, renamed my real repo from `Credex` to `tokentrim` (GitHub keeps the old link working and keeps the full history), and connected Vercel to it. The next push reached the live site in about a minute.

What I took from it: when a deploy "doesn't work", first prove which version is live, using something that differs between versions. Here that was the number of font files. Without that check I would have kept waiting on a cache that wasn't the problem.

## 2. A decision I reversed: which model reads the plain-English box

I changed this twice.

On Day 3 the intake used Claude Opus 5.5 with a 4,000-token output limit, because I wanted the best reading of messy descriptions. When I worked out the daily spend cap, each call had to reserve its worst case, about $0.09, so a $4 budget covered only about 45 uses a day. One busy post could switch the feature off before lunch.

On Day 4 I moved to Claude Haiku 5.5. Turning a short description into fields is extraction, not hard reasoning, and the same budget now covered about 1,900 calls a day.

On Day 5 I reversed it again, to gpt-oss-120b on Groq's free plan. Two things changed my mind. First, I wanted the whole project to run without paying for anything. Second, Groq enforces a JSON schema while the model writes (strict mode), which is the property I cared about most. A free plan also means a visitor can't run up a bill at all, which is a stronger guarantee than any cap in my code.

The cost of the switch is a hard limit: 100 calls a day and 8,000 tokens a minute. I checked that the largest possible request, a 2,000-character description plus the prompt and schema, is about 5,900 tokens, so it fits. When the daily limit is reached, the visitor is told and sent to the manual form, which always works.

The same thinking reversed my email choice on Day 6. Resend's free plan only delivers to the account owner until you verify a domain, and a domain costs money, so reviewers who typed their email would get nothing. I moved report emails to a Gmail account with an app password, which is free and reaches anyone, and kept Resend as a fallback.

## 3. How the intake prompt evolved

The first version asked the model to fill nine fields per workload and to list every field it guessed. I tested it on the live site on 20 December, and this input broke it:

> We spend about $8k a month on Claude Opus for a coding assistant with 25 developers.

It returned 2,000 requests a month with 500 tokens in and 300 out, all marked as guessed. That costs about $16 a month. The person told us their bill and the model ignored it, so the report would have started from a number off by a factor of 500.

My first idea was to tell the model to work out the request count from the bill. I dropped that because the model would need every price in the prompt and would have to do several steps of arithmetic, which language models get wrong. Instead the schema got a new field, `statedMonthlySpendUsd`, and the model only copies the dollar amount. My own code then fits the guessed values to that bill, using the same price table the report uses. It never changes a number the person actually stated. On the next run the same input became 500,000 requests, which is exactly $8,000 a month at Opus prices, so the report now starts at $8,000.

The same test run found a second problem. "A 3k token system prompt" was read as 3,000 input tokens, 100% cacheable. The visitor's own message was missing, so caching looked better than it is. The prompt now defines input tokens as everything sent per call.

Version 2 then failed on "Our Gemini bill is $3000/month. Most of it is search over our help docs, the rest is a nightly job": the model gave up on splitting the bill and put an internal field name in its note. Version 3 added a separate field for a bill shared by several uses (the code splits it), one worked example of what counts as a guess, and a rule against field names in notes. All the before and after outputs are in `PROMPTS.md`.

## 4. How I used AI coding tools

I used Claude Code in the desktop app for most of the build: writing the engine, the form, the API routes and the tests, clicking through the site in its browser to check each change, running Lighthouse, and drafting the documents.

I didn't trust it with prices. Every price had to come from the provider's own pricing page, with the link and check date in `PRICING_SOURCES.md`, and when the prices were re-checked on Day 3 three real errors turned up (one was a Gemini "text model" whose price belonged to a video model). The customer conversations are my own notes, not generated. I created the Vercel, Neon, Groq and Gmail accounts myself, and the keys went straight into Vercel; they were never pasted into the chat or committed. I also didn't take its claims on trust: the later engine and intake fixes each started with a test that failed, and numbers in the docs had to point to a source.

One time it was wrong and I caught it: while setting up the database on Day 6, it told me to paste the whole `schema.sql` file into Vercel's query editor and run it. I got "cannot insert multiple commands into a prepared statement", and the editor's "Read-only" box was ticked as well. I sent it a screenshot. It had assumed the editor runs a whole script at once; it actually runs one statement at a time. We ran the four `create table` statements one by one with Read-only off, and I checked all four tables in the Schema view.

## 5. Self-rating

- **Discipline: 8/10.** I committed on five days in a row, 17 to 21 December, and wrote a build log entry every day. I lose points because I started late and did most of the work late at night.
- **Code quality: 9/10.** There are 61 automated tests, strict TypeScript and CI on every push, and the later bug fixes began with a failing test. It isn't a 10 because I only cleaned out copied styles and dead code on the last day.
- **Design sense: 9/10.** The landing page has its own look, with a receipt that prints and a live price ticker, and it scores 100 on all three Lighthouse checks. Two animations failed colour-contrast checks at first, which I caught and fixed.
- **Problem-solving: 9/10.** I found both the Vercel private-copy problem and the $8k intake bug by testing the live site, and proved the cause before fixing anything, such as counting font files to see which build was live.
- **Product thinking: 8/10.** The unit economics showed that cutting a customer's bill also cuts what Meterline earns from them. One conversation, about usage doubling in a few months, led me to add the growth view to the report.
