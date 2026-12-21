import { Faq } from "@/components/Faq";
import { Calculator } from "@/components/calculator/Calculator";
import { BillReceipt } from "@/components/site/BillReceipt";
import { primaryButton, SiteHeader } from "@/components/site/SiteHeader";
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
          <a href="#faq-heading" className="hidden text-stone-700 hover:text-stone-950 sm:inline">
            FAQ
          </a>
          <a href="#calculator" className={primaryButton}>
            Check my bill
          </a>
        </nav>
      </SiteHeader>

      <main className="flex flex-1 flex-col">
        <section className="dot-grid border-b border-stone-200">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-20">
            <div className="flex flex-col gap-6">
              <p className="w-fit rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-medium text-emerald-800">
                Free LLM cost check · {MODELS.length} models from {PROVIDER_COUNT} providers
              </p>
              <h1 className="max-w-2xl text-balance text-4xl font-semibold tracking-tight text-stone-950 sm:text-6xl">
                Find out what your LLM bill <span className="marker">should be.</span>
              </h1>
              <p className="max-w-xl text-lg text-stone-700">
                See the cheaper models that still meet your quality bar, the caching and batch
                discounts you&apos;re missing, and what you&apos;d save. Free, no sign-up.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <a href="#calculator" className={`${primaryButton} px-6 py-3 text-base`}>
                  Check my bill
                </a>
                <span className="text-sm text-stone-600">Takes about a minute.</span>
              </div>
            </div>
            <BillReceipt />
          </div>
        </section>

        <div className="mx-auto flex w-full max-w-5xl flex-col gap-14 px-4 py-12 sm:px-6 sm:py-16">
          <ol className="grid gap-4 sm:grid-cols-3" aria-label="How it works">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-3">
                <span
                  aria-hidden
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-stone-950 text-sm font-semibold text-white"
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
