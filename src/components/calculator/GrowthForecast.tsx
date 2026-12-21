"use client";

import { useId, useMemo, useState } from "react";
import { forecastReport, GROWTH_FACTORS, type GrowthFactor } from "@/lib/engine/forecast";
import { formatUsd } from "@/lib/labels";
import type { WorkloadLine } from "@/lib/types";
import { card } from "../ui";

/** "What if we grow?": the same workloads at 2x to 10x today's volume, at today's prices. */
export function GrowthForecast({ lines }: { lines: WorkloadLine[] }) {
  const [factor, setFactor] = useState<GrowthFactor>(2);
  const name = useId();
  const report = useMemo(() => forecastReport(lines, factor), [lines, factor]);
  const max = Math.max(report.currentMonthly, 1);
  const label = factor === 1 ? "today's usage" : `${factor}× today's usage`;

  const bars = [
    { title: "As you are", value: report.currentMonthly, tone: "bg-stone-400" },
    { title: "With the changes", value: report.optimisedMonthly, tone: "bg-emerald-600" },
  ];

  return (
    <section
      aria-labelledby={`${name}-heading`}
      className={card}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 id={`${name}-heading`} className="text-lg font-semibold text-stone-900">
            What if your usage grows?
          </h3>
          <p className="mt-1 text-sm text-stone-600">
            The same workloads with more requests, at today&apos;s list prices.
          </p>
        </div>
        <fieldset>
          <legend className="sr-only">Usage compared with today</legend>
          <div className="flex rounded-full bg-stone-100 p-1">
            {GROWTH_FACTORS.map((f) => (
              <label
                key={f}
                className="cursor-pointer rounded-full px-3 py-1.5 text-sm font-medium text-stone-700 has-checked:bg-stone-900 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-emerald-700"
              >
                <input
                  type="radio"
                  name={name}
                  value={f}
                  checked={factor === f}
                  onChange={() => setFactor(f)}
                  className="sr-only"
                />
                {f === 1 ? "Today" : `${f}×`}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <dl className="mt-5 flex flex-col gap-3">
        {bars.map((b) => (
          <div key={b.title} className="grid grid-cols-[7.5rem_1fr] items-center gap-3 sm:grid-cols-[9rem_1fr]">
            <dt className="text-sm text-stone-700">{b.title}</dt>
            <dd className="flex items-center gap-2">
              <span
                aria-hidden
                className={`h-5 rounded-r-[4px] transition-[width] duration-300 motion-reduce:transition-none ${b.tone}`}
                style={{ width: `max(${(b.value / max) * 75}%, 3px)` }}
              />
              <span className="shrink-0 text-sm font-semibold tabular-nums text-stone-900">
                {formatUsd(b.value)}/mo
              </span>
            </dd>
          </div>
        ))}
      </dl>

      <p aria-live="polite" className="mt-4 text-sm text-stone-800">
        At {label} you&apos;d spend <strong className="tabular-nums">{formatUsd(report.currentMonthly)}</strong> a
        month as you are, or <strong className="tabular-nums">{formatUsd(report.optimisedMonthly)}</strong> with
        the changes below. That&apos;s{" "}
        <strong className="tabular-nums text-emerald-800">{formatUsd(report.savingAnnual)}</strong> a year.
      </p>
      <p className="mt-2 text-xs text-stone-500">
        Providers sometimes offer volume discounts at higher spend; this doesn&apos;t include them.
      </p>
    </section>
  );
}
