import { Faq } from "@/components/Faq";
import { Calculator } from "@/components/calculator/Calculator";
import { BillReceipt } from "@/components/site/BillReceipt";
import { PriceTicker } from "@/components/site/PriceTicker";
import { neonButton, SiteHeader } from "@/components/site/SiteHeader";
import { MODELS } from "@/lib/pricing/catalog";

const PROVIDER_COUNT = new Set(MODELS.map((m) => m.provider)).size;

const STEPS = [
  { title: "Describe what you run", text: "In a sentence, or line by line in the form." },
  { title: "Check the numbers", text: "Anything we guessed is marked for you to confirm." },
  { title: "See what to change", text: "A cheaper model, caching, batch, and what each saves." },
];

export default function Home() {
  return (
    <>
      <SiteHeader>
        <nav aria-label="Main" className="flex items-center gap-5 text-sm">
          <a href="#faq-heading" className="hidden text-stone-300 hover:text-white sm:inline">
            FAQ
          </a>
          <a href="#calculator" className={neonButton}>
            Check my bill
          </a>
        </nav>
      </SiteHeader>

      <main className="flex flex-1 flex-col">
        <section className="relative isolate overflow-hidden bg-stone-950 text-white">
          {/* Glow and grid: decoration only. */}
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="aurora absolute -top-40 -left-32 size-[36rem] rounded-full bg-emerald-500/25 blur-3xl" />
            <div className="aurora absolute top-24 -right-40 size-[30rem] rounded-full bg-teal-400/15 blur-3xl [animation-delay:-7s]" />
            <div className="hero-grid absolute inset-0" />
          </div>

          <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-12 pb-6 sm:px-6 sm:pt-16 lg:grid-cols-[1.15fr_0.85fr] lg:pt-20 lg:pb-10">
            <div className="flex flex-col gap-6">
              <p className="w-fit rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-emerald-300">
                <span aria-hidden className="mr-1.5 inline-block size-1.5 rounded-full bg-emerald-400 align-middle shadow-[0_0_8px_#34d399]" />
                Free LLM cost check · {MODELS.length} models from {PROVIDER_COUNT} providers
              </p>
              <h1 className="max-w-2xl text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
                Find out what your LLM bill{" "}
                <span className="relative whitespace-nowrap text-emerald-300">
                  should be.
                  <svg
                    aria-hidden
                    viewBox="0 0 300 16"
                    preserveAspectRatio="none"
                    className="underline-draw absolute -bottom-2 left-0 h-3 w-full text-emerald-400"
                  >
                    <path d="M2 11C60 4 140 2 298 7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" pathLength="1" />
                  </svg>
                </span>
              </h1>
              <p className="max-w-xl text-lg text-stone-300">
                See the cheaper models that still meet your quality bar, the caching and batch
                discounts you&apos;re missing, and what you&apos;d save. Free, no sign-up.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <a href="#calculator" className={`${neonButton} px-6 py-3 text-base`}>
                  Check my bill
                </a>
                <span className="text-sm text-stone-400">Takes about a minute.</span>
              </div>
            </div>
            <BillReceipt />
          </div>
          <PriceTicker />
        </section>

        <div className="mx-auto flex w-full max-w-5xl flex-col gap-14 px-4 py-12 sm:px-6 sm:py-16">
          <ol className="grid gap-4 sm:grid-cols-3" aria-label="How it works">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-3">
                <span
                  aria-hidden
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-stone-950 text-sm font-semibold text-emerald-300 ring-4 ring-emerald-100"
                >
                  {i + 1}
                </span>
                <span>
                  <span className="block font-semibold text-stone-950">{s.title}</span>
                  <span className="block text-sm text-stone-600">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>

          <div id="calculator" className="scroll-mt-20">
            <Calculator />
          </div>

          <Faq />
        </div>
      </main>
    </>
  );
}
