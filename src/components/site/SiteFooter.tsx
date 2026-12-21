import Link from "next/link";

const REPO = "https://github.com/HarshwardhanTrivedi/tokentrim";

export function SiteFooter() {
  return (
    <footer className="mt-20">
      <div aria-hidden className="torn-up bg-stone-950" />
      <div className="relative isolate overflow-hidden bg-stone-950 text-stone-300">
        <div aria-hidden className="pointer-events-none absolute -bottom-40 left-1/2 -z-10 size-[40rem] -translate-x-1/2 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pt-14 pb-6 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <p className="max-w-md text-2xl font-semibold tracking-tight text-white text-balance sm:text-3xl">
              Your LLM bill, with the waste trimmed off.
            </p>
            <Link
              href="/#calculator"
              className="inline-flex w-fit items-center justify-center rounded-full bg-emerald-400 px-6 py-3 font-semibold text-stone-950 shadow-[0_0_24px_-4px_rgba(52,211,153,0.7)] transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
            >
              Check my bill
            </Link>
          </div>
          <div className="flex flex-col gap-2 border-t border-white/10 pt-6 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p>
              Free, no sign-up. Prices come from each provider&apos;s official pricing page.
            </p>
            <p className="flex gap-5">
              <a className="underline underline-offset-4 hover:text-white" href={`${REPO}/blob/main/PRICING_SOURCES.md`}>
                Price sources
              </a>
              <a className="underline underline-offset-4 hover:text-white" href={REPO}>
                Source code
              </a>
            </p>
          </div>
          <p
            aria-hidden
            className="wordmark -mb-[0.22em] text-center text-[19vw] leading-none font-semibold tracking-tighter select-none lg:text-[15rem]"
          >
            TokenTrim
          </p>
        </div>
      </div>
    </footer>
  );
}
