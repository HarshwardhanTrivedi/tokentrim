import { buildReport, LEVER_ORDER } from "@/lib/engine/optimize";
import { getModel } from "@/lib/pricing/catalog";
import { formatCount, formatUsd, LEVER_LABEL } from "@/lib/labels";
import { draftToLine, exampleDraft } from "@/lib/workload/draft";

/**
 * The hero's till receipt: the default example run through the real engine when the page is
 * built, so every number on it is one the calculator would show.
 */
export function BillReceipt() {
  const parsed = draftToLine(exampleDraft());
  if (!parsed.ok) return null;
  const line = parsed.line;
  const report = buildReport([line]);
  const levers = LEVER_ORDER.filter((l) => report.savingByLever[l] >= 0.005);

  return (
    <figure className="receipt relative mx-auto w-full max-w-sm rotate-1 font-mono text-[13px] text-stone-800 drop-shadow-[0_18px_28px_rgba(12,10,9,0.18)] sm:text-sm lg:rotate-2">
      <div className="rounded-t-md bg-white px-6 pt-6 pb-8">
        <p className="text-center text-xs font-semibold tracking-[0.2em] text-stone-500 uppercase">
          Monthly LLM bill
        </p>
        <p className="mt-3 border-b border-dashed border-stone-300 pb-3 text-center text-stone-600">
          {line.label} · {getModel(line.modelId).displayName}
          <br />
          {formatCount(line.requestsPerMonth)} chats a month
        </p>

        <dl className="mt-3 flex flex-col gap-1.5">
          <div className="flex justify-between gap-3">
            <dt>List price</dt>
            <dd className="tabular-nums text-stone-500 line-through decoration-red-500/70 decoration-2">
              {formatUsd(report.currentMonthly)}
            </dd>
          </div>
          {levers.map((l) => (
            <div key={l} className="flex justify-between gap-3">
              <dt className="truncate">{LEVER_LABEL[l].replace("Meterline committed capacity", "Meterline 20%")}</dt>
              <dd className="tabular-nums text-emerald-700">−{formatUsd(report.savingByLever[l])}</dd>
            </div>
          ))}
        </dl>

        <div className="relative my-4 flex items-center" aria-hidden>
          <span className="w-full border-t-2 border-dashed border-stone-300" />
          <svg viewBox="0 0 24 24" className="absolute -left-1 size-5 -rotate-90 bg-white text-stone-500">
            <circle cx="6" cy="6" r="3" fill="none" stroke="currentColor" strokeWidth="2" />
            <circle cx="6" cy="18" r="3" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>

        <dl className="flex flex-col gap-1">
          <div className="flex justify-between gap-3 text-base font-semibold text-stone-950">
            <dt>New bill</dt>
            <dd className="tabular-nums">{formatUsd(report.optimisedMonthly)}/mo</dd>
          </div>
          <div className="mt-2 rounded-md bg-emerald-50 px-3 py-2 text-center text-emerald-900">
            <dt className="text-xs uppercase tracking-wider">You keep</dt>
            <dd className="font-sans text-2xl font-semibold tracking-tight tabular-nums">
              {formatUsd(report.savingAnnual)}
              <span className="text-base font-medium"> a year</span>
            </dd>
          </div>
        </dl>
      </div>
      <figcaption className="mt-4 text-center font-sans text-xs text-stone-500">
        The example below, worked out by the calculator.
      </figcaption>
    </figure>
  );
}
