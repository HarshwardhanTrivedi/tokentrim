import { buildReport, LEVER_ORDER } from "@/lib/engine/optimize";
import { formatCount, formatUsd, LEVER_SHORT_LABEL, roundsToZero } from "@/lib/labels";
import { getModel } from "@/lib/pricing/catalog";
import { draftToLine, exampleDraft } from "@/lib/workload/draft";
import { delay } from "../ui";
import { Scissors } from "./Scissors";

/**
 * The hero's till receipt: the default example run through the real engine when the page is
 * built, so every number on it is one the calculator would show. It prints out of a slot,
 * lists the savings, gets snipped, then shows what you keep (all CSS; still for reduced motion).
 */
export function BillReceipt() {
  const parsed = draftToLine(exampleDraft());
  // Runs at build time, so a broken example fails the build instead of blanking the hero.
  if (!parsed.ok) throw new Error("The example workload no longer passes validation");
  const line = parsed.line;
  const report = buildReport([line]);
  const levers = LEVER_ORDER.filter((l) => !roundsToZero(report.savingByLever[l]));
  const cutAt = 1500 + levers.length * 220;

  return (
    <figure className="relative mx-auto w-full max-w-sm rotate-1 lg:rotate-2">
      {/* The printer slot the receipt comes out of. */}
      <div aria-hidden className="relative z-10 mx-auto h-4 w-[calc(100%+1.5rem)] -translate-x-3 rounded-full bg-stone-800 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,255,255,0.08)]" />
      <div className="-mt-2 overflow-hidden px-3 pb-12">
        <div className="receipt-print drop-shadow-[0_24px_30px_rgba(0,0,0,0.45)]">
          <div className="receipt bg-white px-6 pt-7 pb-9 font-mono text-[13px] text-stone-800 sm:text-sm">
            <p className="text-center text-xs font-semibold tracking-[0.2em] text-stone-500 uppercase">
              Monthly LLM bill
            </p>
            <p className="mt-3 border-b border-dashed border-stone-300 pb-3 text-center text-stone-600">
              {line.label} · {getModel(line.modelId).displayName}
              <br />
              {formatCount(line.requestsPerMonth)} {line.taskType === "chat" ? "chats" : "requests"} a month
            </p>

            <dl className="mt-3 flex flex-col gap-1.5">
              <div className="flex justify-between gap-3">
                <dt>List price</dt>
                <dd className="strike relative tabular-nums text-stone-500" style={delay(cutAt + 300)}>
                  {formatUsd(report.currentMonthly)}
                </dd>
              </div>
              {levers.map((l, i) => (
                <div key={l} className="receipt-item flex justify-between gap-3" style={delay(1300 + i * 220)}>
                  <dt className="truncate">{LEVER_SHORT_LABEL[l]}</dt>
                  <dd className="tabular-nums text-emerald-700">−{formatUsd(report.savingByLever[l])}</dd>
                </div>
              ))}
            </dl>

            <div aria-hidden className="relative my-4 flex items-center">
              <span className="w-full border-t-2 border-dashed border-stone-300" />
              <span className="snip absolute inset-0 flex items-center" style={delay(cutAt)}>
                <Scissors className="size-6 -translate-x-1/2 -rotate-90 bg-white px-0.5 text-stone-600" />
              </span>
            </div>

            <dl className="receipt-item flex flex-col gap-1" style={delay(cutAt + 500)}>
              <div className="flex justify-between gap-3 text-base font-semibold text-stone-950">
                <dt>New bill</dt>
                <dd className="tabular-nums">{formatUsd(report.optimisedMonthly)}/mo</dd>
              </div>
              <div className="receipt-pop mt-2 rounded-md bg-emerald-50 px-3 py-2 text-center text-emerald-900" style={delay(cutAt + 800)}>
                <dt className="text-xs uppercase tracking-wider">You keep</dt>
                <dd className="font-sans text-2xl font-semibold tracking-tight tabular-nums">
                  {formatUsd(report.savingAnnual)}
                  <span className="text-base font-medium"> a year</span>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
      <figcaption className="-mt-8 text-center text-xs text-stone-400">
        The example below, worked out by the calculator.
      </figcaption>
    </figure>
  );
}
