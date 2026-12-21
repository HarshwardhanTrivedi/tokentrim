import type { ReactNode } from "react";
import { COMMITTED_DISCOUNT, EFFICIENT_THRESHOLD_USD } from "@/lib/engine/assumptions";
import type { LineResult, ModelOption, Report } from "@/lib/engine/optimize";
import {
  formatCount,
  formatPercent,
  formatUsd,
  LEVER_LABEL,
  QUALITY_LABEL,
  roundsToZero,
  TASK_LABEL,
  TIER_LABEL,
} from "@/lib/labels";
import { getModel } from "@/lib/pricing/catalog";
import type { WorkloadLine } from "@/lib/types";
import { card, delay as animationDelay, eyebrow } from "../ui";
import { LeverChart } from "./LeverChart";

interface ReportViewProps {
  report: Report;
  lines: WorkloadLine[];
  stale?: boolean;
  /** "public" is the shared page: same numbers, worded for someone who isn't the owner. */
  audience?: "owner" | "public";
  /** Rendered between the summary and the line-by-line detail. */
  children?: ReactNode;
}

function Headline({ label, value, accent, delay = 0 }: { label: string; value: string; accent?: boolean; delay?: number }) {
  return (
    <div className="report-rise relative p-5 sm:p-6" style={animationDelay(delay)}>
      <p className="text-sm text-stone-400">{label}</p>
      <p
        className={`mt-1 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl ${
          accent ? "saving-glow text-emerald-300" : "text-white"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function Verdict({ report, isPublic }: { report: Report; isPublic: boolean }) {
  if (report.verdict === "already-efficient") {
    return (
      <div className="rounded-2xl border border-stone-300 bg-stone-100 p-5">
        <p className="font-semibold text-stone-900">{isPublic ? "This setup" : "Your setup"} is already efficient.</p>
        <p className="mt-1 text-sm text-stone-700">
          Switching models, caching and batching would save under ${EFFICIENT_THRESHOLD_USD} a month, so we won&apos;t
          pretend otherwise. Prices drop often, though: this is worth re-checking when they do.
        </p>
      </div>
    );
  }
  if (report.verdict === "high-savings") {
    return (
      <div className="rounded-3xl bg-emerald-900 bg-[radial-gradient(circle_at_top_right,#047857,transparent_60%)] p-5 text-white sm:p-7">
        <p className="text-lg font-semibold">
          {isPublic ? "This team" : "You"} could keep {formatUsd(report.savingAnnual)} a year.
        </p>
        <p className="mt-1 text-sm text-emerald-100">
          At this volume, Meterline&apos;s committed-use capacity and routing gateway can capture
          these savings without a rewrite: one endpoint, the right model per request, and
          a discount on top.
        </p>
        {!isPublic && (
          <a
            href="#save-report"
            className="mt-4 inline-block rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Hear from Meterline
          </a>
        )}
      </div>
    );
  }
  return null;
}

function changeSummary(r: LineResult): string {
  const current = getModel(r.currentModelId).displayName;
  const recommended = getModel(r.recommendedModelId).displayName;
  const parts = [r.recommendedModelId === r.currentModelId ? `Keep ${current}` : `Switch to ${recommended}`];
  if (r.routing) {
    parts.push(
      `route ${formatPercent(r.routing.share)} to ${getModel(r.routing.targetModelId).displayName}`,
    );
  }
  return parts.join(", ");
}

/** A deterministic one-liner on why you might pick this option over the cheapest. */
function tradeOff(option: ModelOption, index: number, options: ModelOption[], r: LineResult): string {
  const cheapest = options[0];
  const extra = option.monthlyCost - cheapest.monthlyCost;
  if (option.modelId === r.currentModelId) return "Your current model with caching and batch turned on.";
  const sameProvider = getModel(option.modelId).provider === getModel(r.currentModelId).provider;
  if (index === 0) {
    return sameProvider
      ? "Cheapest model that meets your quality bar, from the provider you already use."
      : "Cheapest model that meets your quality bar.";
  }
  const cost = roundsToZero(extra) ? "at the same price" : `for ${formatUsd(extra)}/mo more`;
  if (option.tier < cheapest.tier) return `Rated a tier higher than the cheapest, ${cost}.`;
  if (option.tier > cheapest.tier) return `Rated a tier lower for this task, ${cost}; only worth it to avoid a provider.`;
  if (sameProvider) {
    return `Same provider as today (no new account or SDK), ${cost}.`;
  }
  return `Same tier from another provider, ${cost}; a good fallback.`;
}

function LineCard({ r, line }: { r: LineResult; line: WorkloadLine }) {
  const appliedLevers = r.steps.filter((s) => s.applied);
  return (
    <article className={card}>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold text-stone-900">{r.label}</h3>
        <p className="text-sm text-stone-600">
          {formatCount(line.requestsPerMonth)} requests/mo · {TASK_LABEL[line.taskType]} ·{" "}
          {QUALITY_LABEL[line.quality]}
        </p>
      </header>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_1fr_auto_auto] sm:items-center">
        <div>
          <p className="text-xs uppercase tracking-wide text-stone-500">Today</p>
          <p className="font-medium text-stone-900">{getModel(r.currentModelId).displayName}</p>
          <p className="tabular-nums text-stone-700">{formatUsd(r.currentMonthly)}/mo</p>
        </div>
        <span aria-hidden className="hidden text-stone-400 sm:block">→</span>
        <div>
          <p className="text-xs uppercase tracking-wide text-stone-500">Recommended</p>
          <p className="font-medium text-stone-900">{changeSummary(r)}</p>
          <p className="tabular-nums text-stone-700">{formatUsd(r.optimisedMonthly)}/mo</p>
        </div>
        <span aria-hidden className="hidden text-stone-400 sm:block">→</span>
        <div className="sm:text-right">
          <p className="text-xs uppercase tracking-wide text-stone-500">Saving</p>
          <p className="text-xl font-semibold tabular-nums text-emerald-700">
            {formatUsd(r.savingMonthly)}/mo
          </p>
        </div>
      </div>

      <p className="mt-4 text-sm text-stone-700">{r.reason}</p>

      {appliedLevers.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Levers applied to this line">
          {appliedLevers.map((s) => (
            <li
              key={s.lever}
              className="rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-700"
              title={s.detail}
            >
              {LEVER_LABEL[s.lever]} −{formatUsd(s.saving)}
            </li>
          ))}
        </ul>
      )}

      {r.topOptions.length > 0 && (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <caption className="mb-2 text-left font-medium text-stone-800">
              Top {r.topOptions.length} models that meet your quality bar
            </caption>
            <thead>
              <tr className="border-b border-stone-200 text-stone-600">
                <th scope="col" className="py-2 pr-3 font-medium">Model</th>
                <th scope="col" className="py-2 pr-3 font-medium">Quality</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Cost/mo*</th>
                <th scope="col" className="py-2 font-medium">Trade-off</th>
              </tr>
            </thead>
            <tbody>
              {r.topOptions.map((o, i, all) => (
                <tr key={o.modelId} className="border-b border-stone-100 align-top">
                  <th scope="row" className="py-2 pr-3 font-medium text-stone-900">
                    {o.displayName}
                  </th>
                  <td className="py-2 pr-3 whitespace-nowrap text-stone-700">{TIER_LABEL[o.tier]}</td>
                  <td className="py-2 pr-3 text-right tabular-nums text-stone-900">
                    {formatUsd(o.monthlyCost)}
                  </td>
                  <td className="py-2 text-stone-700">{tradeOff(o, i, all, r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-stone-500">
            *At list price with your caching and batch shares applied, before routing and the
            Meterline discount.
          </p>
        </div>
      )}
    </article>
  );
}

export function ReportView({ report, lines, stale, audience = "owner", children }: ReportViewProps) {
  const isPublic = audience === "public";
  const Heading = isPublic ? "h1" : "h2";
  const Subheading = isPublic ? "h2" : "h3";
  return (
    <section aria-labelledby="report-heading" className="flex flex-col gap-5">
      <div>
        {!isPublic && (
          <p className={`${eyebrow} text-xs`}>Step 3</p>
        )}
        <Heading
          id="report-heading"
          tabIndex={-1}
          className="mt-1 text-2xl font-semibold text-stone-950 outline-none sm:text-3xl"
        >
          {isPublic ? "LLM cost report" : "Your report"}
        </Heading>
      </div>

      {stale && (
        <p role="status" className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          You&apos;ve changed the inputs since this was calculated. Recalculate to update it.
        </p>
      )}

      <div className="relative isolate grid divide-y divide-white/10 overflow-hidden rounded-3xl bg-stone-950 shadow-lg shadow-stone-950/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div aria-hidden className="glow pointer-events-none absolute -top-48 -right-40 -z-10 size-[30rem] [--glow:rgb(16_185_129/0.25)]" />
        <Headline label={isPublic ? "Spend today" : "You spend today"} value={`${formatUsd(report.currentMonthly)}/mo`} />
        <Headline label={isPublic ? "Could be" : "You could spend"} value={`${formatUsd(report.optimisedMonthly)}/mo`} delay={150} />
        <Headline label="Annual saving" value={formatUsd(report.savingAnnual)} accent delay={300} />
      </div>
      {report.savingByLever.committed > 0 && (
        <p className="-mt-2 text-xs text-stone-600">
          Includes {formatUsd(report.savingByLever.committed)}/mo from Meterline&apos;s committed-capacity
          discount, assumed to be a flat {formatPercent(COMMITTED_DISCOUNT)} off list price.
        </p>
      )}

      <Verdict report={report} isPublic={isPublic} />

      <LeverChart savingByLever={report.savingByLever} />

      {children}

      <Subheading className="mt-2 text-xl font-semibold text-stone-900">Line by line</Subheading>
      {/* buildReport keeps the order of its input, so result i belongs to line i. */}
      {report.lines.map((r, i) => (
        <LineCard key={r.lineId} r={r} line={lines[i]} />
      ))}
    </section>
  );
}
