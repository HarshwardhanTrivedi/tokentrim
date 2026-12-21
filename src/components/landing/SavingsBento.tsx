import { COMMITTED_DISCOUNT, ROUTABLE_SHARE } from "@/lib/engine/assumptions";
import { formatPercent, formatPricePerM } from "@/lib/labels";
import { MODELS } from "@/lib/pricing/catalog";
import { eyebrow } from "../ui";

// Every figure below is worked out from the price catalogue and the engine's own assumptions,
// so this section can't drift from what the calculator does.
const outputs = MODELS.map((m) => m.standard.outputPerM);
const maxOutput = Math.max(...outputs);
const minOutput = Math.min(...outputs);
const priceSpread = Math.round(maxOutput / minOutput);
const cheapCache = MODELS.filter(
  (m) => m.standard.cacheReadPerM !== null && m.standard.cacheReadPerM <= m.standard.inputPerM * 0.1,
).length;
const halfBatch = MODELS.filter((m) => m.batchMultiplier === 0.5).length;
const maxRoutable = formatPercent(Math.max(...Object.values(ROUTABLE_SHARE)));

const tile = "reveal relative overflow-hidden rounded-3xl p-6 sm:p-7";

export function SavingsBento() {
  return (
    <section aria-labelledby="levers-heading" className="flex flex-col gap-6">
      <div className="max-w-2xl">
        <p className={`${eyebrow} text-sm`}>Where the money comes from</p>
        <h2 id="levers-heading" className="mt-2 text-3xl font-semibold tracking-tight text-balance text-stone-950 sm:text-4xl">
          Four ways your bill gets smaller, checked in order.
        </h2>
      </div>

      <div className="grid gap-4 md:grid-cols-6">
        {/* 1. Cheaper model: the big one. */}
        <article className={`${tile} bg-stone-950 text-white md:col-span-4`}>
          <div aria-hidden className="glow pointer-events-none absolute -top-40 -right-32 size-[28rem] [--glow:rgb(16_185_129/0.3)]" />
          <p className="text-sm font-medium text-emerald-300">1 · Cheaper model</p>
          <p className="mt-3 text-5xl font-semibold tracking-tight sm:text-6xl">
            {priceSpread}×
          </p>
          <p className="mt-2 max-w-md text-stone-300">
            The gap between the dearest and cheapest output price across {MODELS.length} models. We
            only suggest ones rated good enough for your kind of task.
          </p>
          <div aria-hidden className="mt-6 flex flex-col gap-2 font-mono text-xs text-stone-400">
            <div className="flex items-center gap-3">
              <span className="bar-draw h-3 w-full rounded-full bg-gradient-to-r from-stone-500 to-stone-400" />
              <span className="shrink-0">{formatPricePerM(maxOutput)}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="mr-auto h-3 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399]" />
              <span className="shrink-0 text-emerald-300">{formatPricePerM(minOutput)}</span>
            </div>
          </div>
        </article>

        {/* 2. Routing: one stream splits in two. */}
        <article className={`${tile} border border-stone-200 bg-white md:col-span-2`}>
          <p className="text-sm font-medium text-emerald-800">2 · Routing</p>
          <svg aria-hidden viewBox="0 0 200 90" className="mt-4 h-24 w-full">
            <path d="M0 45H80C110 45 110 15 140 15H200" fill="none" stroke="#d6d3d1" strokeWidth="2" />
            <path d="M80 45C110 45 110 75 140 75H200" fill="none" stroke="#6ee7b7" strokeWidth="2" />
            <circle r="5" className="route-dot fill-stone-800" style={{ offsetPath: "path('M0 45H80C110 45 110 15 140 15H200')" }} />
            <circle r="5" className="route-dot fill-emerald-500" style={{ offsetPath: "path('M0 45H80C110 45 110 75 140 75H200')", animationDelay: "-1.2s" }} />
            <text x="200" y="10" textAnchor="end" className="fill-stone-600 text-[10px]">hard → big model</text>
            <text x="200" y="88" textAnchor="end" className="fill-emerald-800 text-[10px]">easy → small model</text>
          </svg>
          <p className="mt-3 text-stone-700">
            If you need a top model, the easy requests can still go to a small one. We assume at most{" "}
            {maxRoutable} of them are easy.
          </p>
        </article>

        {/* 3. Caching: the repeated part of the prompt gets cheap. */}
        <article className={`${tile} border border-stone-200 bg-white md:col-span-3`}>
          <p className="text-sm font-medium text-emerald-800">3 · Prompt caching</p>
          <div aria-hidden className="mt-4 flex flex-col gap-1.5">
            {[100, 92, 96, 70].map((w, i) => (
              <span
                key={i}
                className="cache-row h-2.5 rounded-full"
                style={{ width: `${w}%`, animationDelay: `${i * 0.25}s` }}
              />
            ))}
            <span className="h-2.5 w-2/5 rounded-full bg-stone-800" />
          </div>
          <p className="mt-4 text-stone-700">
            The part of your prompt that repeats every time costs 10% of the normal input price or
            less on {cheapCache} of {MODELS.length} models.
          </p>
        </article>

        {/* 4. Batch: half price overnight. */}
        <article className={`${tile} border border-stone-200 bg-gradient-to-br from-indigo-950 to-stone-950 text-white md:col-span-3`}>
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {[
              [12, 20], [30, 60], [55, 18], [70, 70], [85, 35], [45, 80],
            ].map(([x, y], i) => (
              <span
                key={i}
                className="twinkle absolute size-1 rounded-full bg-white"
                style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.4}s` }}
              />
            ))}
          </div>
          <div className="relative">
            <p className="text-sm font-medium text-indigo-200">4 · Batch API</p>
            <div className="mt-3 flex items-center gap-4">
              <svg aria-hidden viewBox="0 0 24 24" className="size-12 text-amber-200">
                <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" fill="currentColor" />
              </svg>
              <p className="text-5xl font-semibold tracking-tight">½ price</p>
            </div>
            <p className="mt-3 text-indigo-100">
              Work that can wait up to a day, like nightly tagging, runs at half price on {halfBatch}{" "}
              of {MODELS.length} models.
            </p>
          </div>
        </article>

        {/* On top: the Meterline discount, as a coupon. */}
        <article className={`${tile} coupon bg-emerald-400 text-stone-950 md:col-span-6`}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:px-6">
            <p className="text-sm font-semibold tracking-wider uppercase">On top, with Meterline</p>
            <p className="text-4xl font-semibold tracking-tight sm:text-5xl">{formatPercent(COMMITTED_DISCOUNT)} off</p>
            <p className="max-w-sm text-stone-900">
              Committed capacity, taken off whatever is left. Always shown on its own line, so you can
              see your saving without it.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
