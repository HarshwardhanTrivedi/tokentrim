const STEPS = [
  {
    title: "Describe what you run",
    text: "In a sentence, or line by line in the form.",
    icon: <path d="M4 6h16M4 12h10M4 18h7" />,
  },
  {
    title: "Check the numbers",
    text: "Anything we guessed is marked for you to confirm.",
    icon: <path d="m5 12 4.5 4.5L19 7" />,
  },
  {
    title: "See what to change",
    text: "A cheaper model, caching, batch, and what each saves.",
    icon: <path d="M4 17 10 11l4 4 6-7M15 8h5v5" />,
  },
];

/**
 * Three steps joined by a dashed cut line. As the section scrolls into view a pair of scissors
 * runs along the line and leaves it cut in green (scroll-driven CSS; without support, or with
 * reduced motion, the line is simply shown already cut).
 */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className="cut-track relative">
      <h2 id="how-heading" className="text-sm font-semibold tracking-wider text-emerald-800 uppercase">
        How it works
      </h2>
      <div aria-hidden className="absolute top-[4.25rem] right-[16%] left-[16%] hidden sm:block">
        <span className="block border-t-2 border-dashed border-stone-300" />
        <span className="cut-line absolute inset-x-0 top-0 block h-0.5 origin-left bg-emerald-500" />
        <span className="cut-scissors absolute -top-3 block w-0">
          <svg viewBox="0 0 24 24" className="size-6 -translate-x-1/2 rotate-90 rounded-full bg-stone-50 p-0.5 text-stone-800">
            <circle cx="6" cy="6" r="3" fill="none" stroke="currentColor" strokeWidth="2" />
            <circle cx="6" cy="18" r="3" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </span>
      </div>
      <ol className="relative mt-6 grid gap-6 sm:grid-cols-3 sm:gap-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-4 sm:flex-col sm:items-center sm:text-center">
            <span className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl bg-stone-950 text-emerald-300 shadow-[0_8px_24px_-8px_rgba(16,185,129,0.6)] ring-4 ring-stone-50">
              <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {s.icon}
              </svg>
              <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-emerald-400 text-[11px] font-bold text-stone-950">
                {i + 1}
              </span>
            </span>
            <span>
              <span className="block font-semibold text-stone-950">{s.title}</span>
              <span className="block text-sm text-stone-600">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
