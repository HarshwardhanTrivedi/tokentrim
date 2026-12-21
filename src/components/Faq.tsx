/** The questions people ask before trusting the number. Wording is kept in step with LANDING_COPY.md. */
const QUESTIONS = [
  {
    q: "How accurate is this?",
    a: "The prices are exact: they come from each provider's official pricing page, and every one has a source and a check date. Your result is as good as the volumes you enter. It uses list prices, so it doesn't know about a discount you've negotiated. Where we had to assume something, such as how much traffic can go to a smaller model, we chose the cautious figure.",
  },
  {
    q: "Is my data stored?",
    a: "Not while you use the form: it stays in your browser. If you use the plain-English box, your text is sent to Groq, an AI provider, to be read, and we don't save it. If you create a link or ask for an email, we store the workload you entered and any contact details you gave. The public link never shows your email, company or workload names.",
  },
  {
    q: "Will a cheaper model make my product worse?",
    a: "It might, so test before you switch. We only suggest models rated good enough for your type of task on public benchmarks, and show three options. Try the suggestion on 50 to 100 of your own requests first.",
  },
  {
    q: "Do I need to sign up or connect my API account?",
    a: "No. You need a rough idea of your monthly requests and prompt length. We never ask for an API key.",
  },
  {
    q: "How do you make money?",
    a: "Meterline sells committed LLM capacity at a discount. If your saving is large, we'll say it can help you capture more. That discount is always shown separately, so you can see what you'd save without us.",
  },
];

export function Faq() {
  return (
    <section aria-labelledby="faq-heading" className="grid gap-6 md:grid-cols-[1fr_2fr] md:gap-10">
      <div>
        <h2 id="faq-heading" className="scroll-mt-20 text-3xl font-semibold tracking-tight text-stone-950">
          Questions people ask
        </h2>
        <p className="mt-2 text-stone-600">Before you trust the number.</p>
      </div>
      <div className="flex flex-col gap-3">
        {QUESTIONS.map(({ q, a }) => (
          <details
            key={q}
            className="group rounded-2xl border border-stone-200 bg-white px-5 py-4 transition-colors open:border-emerald-300 open:shadow-[0_8px_30px_-12px_rgba(16,185,129,0.35)] sm:px-6"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-stone-900 [&::-webkit-details-marker]:hidden">
              {q}
              <span
                aria-hidden
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-stone-100 text-lg leading-none text-stone-700 transition-transform group-open:rotate-45 group-open:bg-emerald-400 group-open:text-stone-950"
              >
                +
              </span>
            </summary>
            <p className="mt-3 max-w-3xl text-stone-700">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
