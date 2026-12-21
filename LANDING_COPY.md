# Landing copy

## Hero

**Headline:** Find out what your LLM bill should be.

**Subheadline:** See the cheaper models that still meet your quality bar, the caching and batch discounts you're missing, and what you'd save. Free, no sign-up.

**Primary button:** Check my bill (in the header and the hero; it jumps to the calculator). The form's own button says "Calculate my savings".

## How it works

1. **Describe what you run.** In a sentence, or line by line in the form.
2. **Check the numbers.** Anything we guessed is marked for you to confirm.
3. **See what to change.** A cheaper model, caching, batch, and what each saves.

## Where the money comes from

**Heading:** Four ways your bill gets smaller, checked in order.

The numbers in this section are worked out from the price catalogue and the engine's assumptions when the page is built, so they change if a price changes. Values as of the 2026-12-18 price check:

1. **Cheaper model: 400×.** The gap between the dearest and cheapest output price across 19 models. We only suggest ones rated good enough for your kind of task.
2. **Routing.** If you need a top model, the easy requests can still go to a small one. We assume at most 30% of them are easy.
3. **Prompt caching.** The part of your prompt that repeats every time costs 10% of the normal input price or less on 14 of 19 models.
4. **Batch API: ½ price.** Work that can wait up to a day, like nightly tagging, runs at half price on 17 of 19 models.

**On top, with Meterline: 20% off.** Committed capacity, taken off whatever is left. Always shown on its own line, so you can see your saving without it.

## Footer

**Line:** Your LLM bill, with the waste trimmed off.
**Button:** Check my bill
**Small print:** Free, no sign-up. Prices come from each provider's official pricing page.

## Social proof (mocked)

> **These are mocked examples, not real customers or quotes. They are not shown on the live site.**
>
> "We'd been paying for a frontier model to sort support tickets. I forwarded the report to our CEO and we switched that week."
> *Head of Engineering, 35-person SaaS company (mocked)*
>
> "It told us our setup was already fine. That's why I trusted it." 
> *Founding engineer, seed-stage startup (mocked)*
>
> **412 reports created · $1.9M in yearly savings found** (mocked)

## FAQ

**Heading:** Questions people ask. **Under it:** Before you trust the number.

**How accurate is this?**
The prices are exact: they come from each provider's official pricing page, and every one has a source and a check date. Your result is as good as the volumes you enter. It uses list prices, so it doesn't know about a discount you've negotiated. Where we had to assume something, such as how much traffic can go to a smaller model, we chose the cautious figure.

**Is my data stored?**
Not while you use the form: it stays in your browser. If you use the plain-English box, your text is sent to Groq, an AI provider, to be read, and we don't save it. If you create a link or ask for an email, we store the workload you entered and any contact details you gave. The public link never shows your email, company or workload names.

**Will a cheaper model make my product worse?**
It might, so test before you switch. We only suggest models rated good enough for your type of task on public benchmarks, and show three options. Try the suggestion on 50 to 100 of your own requests first.

**Do I need to sign up or connect my API account?**
No. You need a rough idea of your monthly requests and prompt length. We never ask for an API key.

**How do you make money?**
Meterline sells committed LLM capacity at a discount. If your saving is large, we'll say it can help you capture more. That discount is always shown separately, so you can see what you'd save without us.
