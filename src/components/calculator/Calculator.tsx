"use client";

import { useRef, useState } from "react";
import { buildReport, type Report } from "@/lib/engine/optimize";
import type { WorkloadLine } from "@/lib/types";
import { blankDraft, type DraftField, draftToLine, type FieldErrors } from "@/lib/workload/draft";
import { LIMITS } from "@/lib/workload/schema";
import { useWorkloadDrafts } from "@/lib/workload/store";
import { type IntakeApplied, IntakePanel } from "./IntakePanel";
import { LineEditor } from "./LineEditor";
import { ReportView } from "./ReportView";
import { SaveReport } from "./SaveReport";

interface Calculated {
  report: Report;
  lines: WorkloadLine[];
  /** Serialised inputs at calculation time, to tell when the report is out of date. */
  inputsKey: string;
}

export function Calculator() {
  const [drafts, updateDrafts] = useWorkloadDrafts();
  // Errors only appear after the first Calculate, so the user isn't scolded while typing.
  const [showErrors, setShowErrors] = useState(false);
  const [calculated, setCalculated] = useState<Calculated | null>(null);
  // Fields the plain-English intake guessed, per line. In memory only: a reload clears the marks.
  const [inferred, setInferred] = useState<Record<string, DraftField[]>>({});
  const reportRef = useRef<HTMLDivElement>(null);

  const results = drafts.map(draftToLine);
  const errorsById: Record<string, FieldErrors> = {};
  results.forEach((r, i) => {
    if (!r.ok) errorsById[drafts[i].id] = r.errors;
  });
  const errorCount = Object.values(errorsById).reduce((n, e) => n + Object.keys(e).length, 0);
  const inputsKey = JSON.stringify(drafts);

  const setField = (id: string, field: DraftField, value: string) => {
    updateDrafts((current) => current.map((d) => (d.id === id ? { ...d, [field]: value } : d)));
    // Once the user touches a guessed value, it is theirs.
    if (inferred[id]?.includes(field)) {
      setInferred((m) => ({ ...m, [id]: m[id].filter((f) => f !== field) }));
    }
  };

  const applyIntake = (result: IntakeApplied) => {
    updateDrafts(() => result.drafts);
    setInferred(result.inferred);
    setCalculated(null);
    setShowErrors(result.hasInvalid);
    requestAnimationFrame(() =>
      document.getElementById(`${result.drafts[0].id}-label`)?.focus(),
    );
  };

  const addLine = () =>
    updateDrafts((current) =>
      current.length >= LIMITS.maxLines
        ? current
        : [...current, blankDraft(crypto.randomUUID(), current.at(-1)?.modelId)],
    );

  const removeLine = (id: string) => updateDrafts((current) => current.filter((d) => d.id !== id));

  const calculate = (e: React.FormEvent) => {
    e.preventDefault();
    setShowErrors(true);
    const lines = results.flatMap((r) => (r.ok ? [r.line] : []));
    if (lines.length !== drafts.length) {
      // Send keyboard and screen-reader users to the first field that needs fixing,
      // once React has rendered the error state.
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    setCalculated({ report: buildReport(lines), lines, inputsKey });
    // Wait for the report to render, then move focus to it.
    requestAnimationFrame(() => {
      reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      reportRef.current?.querySelector<HTMLElement>("#report-heading")?.focus({ preventScroll: true });
    });
  };

  return (
    <div className="flex flex-col gap-10">
      <IntakePanel onApply={applyIntake} />

      <form onSubmit={calculate} noValidate className="flex flex-col gap-4" aria-label="Your LLM workload">
        {drafts.map((draft, i) => (
          <LineEditor
            key={draft.id}
            draft={draft}
            index={i}
            errors={showErrors ? errorsById[draft.id] : undefined}
            inferred={inferred[draft.id]}
            canRemove={drafts.length > 1}
            onChange={(field, value) => setField(draft.id, field, value)}
            onRemove={() => removeLine(draft.id)}
          />
        ))}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={addLine}
            disabled={drafts.length >= LIMITS.maxLines}
            className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Add another workload
          </button>
          <button
            type="submit"
            className="rounded-lg bg-emerald-700 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Calculate my savings
          </button>
        </div>
        <p role="status" className="text-sm text-red-700 sm:text-right">
          {showErrors && errorCount > 0
            ? `${errorCount} ${errorCount === 1 ? "field needs" : "fields need"} fixing before we can calculate.`
            : ""}
        </p>
        <p className="text-xs text-stone-500 sm:text-right">
          Saved in this browser as you type. The form itself sends nothing anywhere.
        </p>
      </form>

      <div ref={reportRef} className="scroll-mt-6">
        {calculated && (
          <ReportView
            report={calculated.report}
            lines={calculated.lines}
            stale={calculated.inputsKey !== inputsKey}
          >
            <SaveReport key={calculated.inputsKey} report={calculated.report} lines={calculated.lines} />
          </ReportView>
        )}
      </div>
    </div>
  );
}
