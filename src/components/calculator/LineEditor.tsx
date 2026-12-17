"use client";

import type { ReactNode } from "react";
import { MODELS } from "@/lib/pricing/catalog";
import { PROVIDER_LABEL, QUALITY_LABEL, TASK_LABEL } from "@/lib/labels";
import type { DraftField, DraftLine, FieldErrors } from "@/lib/workload/draft";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/workload/schema";
import type { ProviderId } from "@/lib/types";

const PROVIDERS = [...new Set(MODELS.map((m) => m.provider))] as ProviderId[];

interface LineEditorProps {
  draft: DraftLine;
  index: number;
  errors?: FieldErrors;
  /** Fields the plain-English intake guessed; marked until the user edits them. */
  inferred?: DraftField[];
  canRemove: boolean;
  onChange: (field: DraftField, value: string) => void;
  onRemove: () => void;
}

const inputClass =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 shadow-xs " +
  "focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 " +
  "aria-invalid:border-red-600 aria-invalid:ring-red-600/20";

export function LineEditor({
  draft,
  index,
  errors,
  inferred,
  canRemove,
  onChange,
  onRemove,
}: LineEditorProps) {
  const id = (field: DraftField) => `${draft.id}-${field}`;

  /** Label, control and its error message, wired together for screen readers. */
  const field = (name: DraftField, label: string, control: ReactNode, hint?: string) => {
    const error = errors?.[name];
    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id(name)} className="flex items-center gap-2 text-sm font-medium text-stone-800">
          {label}
          {inferred?.includes(name) && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
              Guessed<span className="sr-only">, please check</span>
            </span>
          )}
        </label>
        {control}
        {hint && !error && (
          <p id={`${id(name)}-hint`} className="text-xs text-stone-600">
            {hint}
          </p>
        )}
        {error && (
          <p id={`${id(name)}-error`} className="text-xs font-medium text-red-700">
            {error}
          </p>
        )}
      </div>
    );
  };

  const a11y = (name: DraftField, hasHint = false) => ({
    id: id(name),
    "aria-invalid": errors?.[name] ? true : undefined,
    "aria-describedby": errors?.[name]
      ? `${id(name)}-error`
      : hasHint
        ? `${id(name)}-hint`
        : undefined,
  });

  const text = (name: DraftField, extra: { inputMode?: "numeric" | "decimal"; placeholder?: string }) => (
    <input
      type="text"
      autoComplete="off"
      className={inputClass}
      value={draft[name]}
      onChange={(e) => onChange(name, e.target.value)}
      {...extra}
      {...a11y(name, true)}
    />
  );

  const percent = (name: "cacheablePrefixPercent" | "batchablePercent") => (
    <div className="relative">
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className={`${inputClass} pr-8`}
        value={draft[name]}
        onChange={(e) => onChange(name, e.target.value)}
        {...a11y(name, true)}
      />
      <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-stone-500">
        %
      </span>
    </div>
  );

  return (
    <fieldset className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
      <legend className="sr-only">Workload line {index + 1}</legend>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="flex-1">
          {field(
            "label",
            `Line ${index + 1}: what is it?`,
            <input
              type="text"
              autoComplete="off"
              placeholder="e.g. Support chatbot"
              maxLength={60}
              className={inputClass}
              value={draft.label}
              onChange={(e) => onChange("label", e.target.value)}
              {...a11y("label")}
            />,
          )}
        </div>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="mt-7 rounded-lg px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900"
          >
            Remove<span className="sr-only"> line {index + 1}</span>
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {field(
          "modelId",
          "Current model",
          <select
            className={inputClass}
            value={draft.modelId}
            onChange={(e) => onChange("modelId", e.target.value)}
            {...a11y("modelId")}
          >
            {PROVIDERS.map((provider) => (
              <optgroup key={provider} label={PROVIDER_LABEL[provider]}>
                {MODELS.filter((m) => m.provider === provider).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>,
        )}
        {field(
          "taskType",
          "Task type",
          <select
            className={inputClass}
            value={draft.taskType}
            onChange={(e) => onChange("taskType", e.target.value)}
            {...a11y("taskType")}
          >
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {TASK_LABEL[t]}
              </option>
            ))}
          </select>,
        )}
        {field(
          "quality",
          "Quality you need",
          <select
            className={inputClass}
            value={draft.quality}
            onChange={(e) => onChange("quality", e.target.value)}
            {...a11y("quality")}
          >
            {QUALITY_REQUIREMENTS.map((q) => (
              <option key={q} value={q}>
                {QUALITY_LABEL[q]}
              </option>
            ))}
          </select>,
        )}
        {field(
          "requestsPerMonth",
          "Requests per month",
          text("requestsPerMonth", { inputMode: "numeric", placeholder: "40,000 or 40k" }),
          "You can type 40k or 1.5M.",
        )}
        {field(
          "avgInputTokens",
          "Avg input tokens per request",
          text("avgInputTokens", { inputMode: "numeric", placeholder: "3,000" }),
          "Prompt + context. 1,000 tokens ≈ 750 words.",
        )}
        {field(
          "avgOutputTokens",
          "Avg output tokens per request",
          text("avgOutputTokens", { inputMode: "numeric", placeholder: "350" }),
          "Length of a typical response.",
        )}
        {field(
          "cacheablePrefixPercent",
          "Repeated prefix share",
          percent("cacheablePrefixPercent"),
          "Share of each prompt that is the same every time (system prompt, shared docs).",
        )}
        {field(
          "batchablePercent",
          "Can wait up to 24 hours",
          percent("batchablePercent"),
          "Share of requests that don't need an instant answer (nightly jobs, backfills).",
        )}
      </div>
    </fieldset>
  );
}
