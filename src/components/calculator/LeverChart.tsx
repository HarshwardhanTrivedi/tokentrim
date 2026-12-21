import { LEVER_ORDER } from "@/lib/engine/optimize";
import { formatUsd, LEVER_LABEL } from "@/lib/labels";
import type { LeverId } from "@/lib/types";

/**
 * Monthly saving per lever, as horizontal bars in one hue. Bars keep the order the engine applies
 * the levers in (not ranked), because each lever is measured on what the previous ones left;
 * reading them top to bottom is reading the calculation.
 */

const ORGANIC: readonly LeverId[] = LEVER_ORDER.filter((l) => l !== "committed");

const WHAT_IT_MEANS: Record<LeverId, string> = {
  downgrade: "Same quality tier, cheaper model",
  routing: "Easy requests go to a small model",
  caching: "Repeated prompt prefix billed at the cached rate",
  batch: "Requests that can wait go through the batch API",
  committed: "Flat 20% off what is left (assumed)",
};

function Bar({ lever, saving, max, total }: { lever: LeverId; saving: number; max: number; total: number }) {
  const width = max > 0 ? (saving / max) * 100 : 0;
  const share = total > 0 ? Math.round((saving / total) * 100) : 0;
  const tooltipId = `lever-tip-${lever}`;
  return (
    <li className="group relative grid grid-cols-[8.5rem_1fr] items-center gap-3 sm:grid-cols-[13rem_1fr]">
      <span className="text-sm text-stone-700">{LEVER_LABEL[lever]}</span>
      <div
        tabIndex={0}
        aria-describedby={tooltipId}
        className="relative flex h-8 items-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
      >
        {/* Bar: 20px thick, square at the baseline, 4px rounded at the data end. */}
        {saving > 0 && (
          <span
            aria-hidden
            className="h-5 rounded-r-[4px] bg-[#059669]"
            style={{ width: `max(${width}%, 3px)` }}
          />
        )}
        <span className="ml-2 shrink-0 text-sm font-semibold tabular-nums text-stone-900">
          {saving > 0 ? formatUsd(saving) : "–"}
        </span>
        <span
          role="tooltip"
          id={tooltipId}
          className="pointer-events-none absolute bottom-full left-0 z-10 mb-1 hidden w-max max-w-64 rounded-md bg-stone-900 px-3 py-2 text-xs text-white shadow-lg group-hover:block group-focus-within:block"
        >
          <span className="block font-semibold">
            {LEVER_LABEL[lever]}: {formatUsd(saving)}/mo
          </span>
          <span className="block text-stone-300">
            {share}% of your total saving. {WHAT_IT_MEANS[lever]}.
          </span>
        </span>
      </div>
    </li>
  );
}

export function LeverChart({ savingByLever }: { savingByLever: Record<LeverId, number> }) {
  const total = LEVER_ORDER.reduce((sum, l) => sum + savingByLever[l], 0);
  const max = Math.max(...LEVER_ORDER.map((l) => savingByLever[l]));

  return (
    <figure className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
      <figcaption className="mb-1 text-base font-semibold text-stone-900">
        Monthly saving by lever
      </figcaption>
      <p className="mb-5 text-sm text-stone-600">
        Applied top to bottom; each lever is measured on the bill the levers above it left, so the
        bars add up to your total saving.
      </p>

      <ol className="flex flex-col gap-1.5" aria-label="Saving per lever, in the order applied">
        {ORGANIC.map((lever) => (
          <Bar key={lever} lever={lever} saving={savingByLever[lever]} max={max} total={total} />
        ))}
      </ol>
      <p className="mt-4 mb-1.5 border-t border-stone-200 pt-3 text-xs font-medium uppercase tracking-wide text-stone-500">
        On top, with Meterline
      </p>
      <ol className="flex flex-col gap-1.5" aria-label="Saving from Meterline committed capacity">
        <Bar lever="committed" saving={savingByLever.committed} max={max} total={total} />
      </ol>

      <details className="mt-5 text-sm">
        <summary className="cursor-pointer font-medium text-stone-700 hover:text-stone-900">
          View as table
        </summary>
        <table className="mt-3 w-full text-left">
          <caption className="sr-only">Monthly saving by lever</caption>
          <thead>
            <tr className="border-b border-stone-200 text-stone-600">
              <th scope="col" className="py-1.5 font-medium">Lever</th>
              <th scope="col" className="py-1.5 text-right font-medium">Saving / month</th>
              <th scope="col" className="py-1.5 text-right font-medium">Share</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {LEVER_ORDER.map((lever) => (
              <tr key={lever} className="border-b border-stone-100">
                <th scope="row" className="py-1.5 font-normal">{LEVER_LABEL[lever]}</th>
                <td className="py-1.5 text-right">{formatUsd(savingByLever[lever])}</td>
                <td className="py-1.5 text-right">
                  {total > 0 ? Math.round((savingByLever[lever] / total) * 100) : 0}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
