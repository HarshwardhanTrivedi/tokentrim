"use client";

import { memo, type ReactNode } from "react";
import { PROVIDER_LABEL, QUALITY_LABEL, TASK_LABEL } from "@/lib/labels";
import { MODELS, PROVIDERS } from "@/lib/pricing/catalog";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/types";
import type { DraftField, DraftLine, FieldErrors } from "@/lib/workload/draft";
import { LIMITS } from "@/lib/workload/schema";
import { card, inputClass } from "../ui";

interface LineEditorProps {
  draft: DraftLine;
  index: number;
  errors?: FieldErrors;
  /** Fields the plain-English intake guessed; marked until the user edits them. */
  inferred?: DraftField[];
  canRemove: boolean;
  /** Stable callbacks keyed by line id, so editing one line doesn't re-render the others. */
  onChange: (id: string, field: DraftField, value: string) => void;
  onRemove: (id: string) => void;
}

// The options never change, so they are built once rather than on every keystroke.
const MODEL_OPTIONS = PROVIDERS.map((provider) => (
  <optgroup key={provider} label={PROVIDER_LABEL[provider]}>
    {MODELS.filter((m) => m.provider === provider).map((m) => (
      <option key={m.id} value={m.id}>
        {m.displayName}
      </option>
    ))}
  </optgroup>
));

const options = (values: readonly string[], label: Record<string, string>) =>
  values.map((v) => (
    <option key={v} value={v}>
      {label[v]}
    </option>
  ));
const TASK_OPTIONS = options(TASK_TYPES, TASK_LABEL);
const QUALITY_OPTIONS = options(QUALITY_REQUIREMENTS, QUALITY_LABEL);

export const LineEditor = memo(function LineEditor({
  draft,
  index,
  errors,
  inferred,
  canRemove,
  onChange,
  onRemove,
}: LineEditorProps) {
  const id = (name: DraftField) => `${draft.id}-${name}`;

  /** The props every control shares: value, change handler, and its error or hint for screen readers. */
  const control = (name: DraftField, hasHint: boolean) => ({
    id: id(name),
    value: draft[name],
    onChange: (e: { target: { value: string } }) => onChange(draft.id, name, e.target.value),
    "aria-invalid": errors?.[name] ? true : undefined,
    "aria-describedby": errors?.[name] ? `${id(name)}-error` : hasHint ? `${id(name)}-hint` : undefined,
  });

  /** Label, control and its error message, wired together. */
  const field = (name: DraftField, label: string, input: ReactNode, hint?: string) => {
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
        {input}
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

  const select = (name: DraftField, label: string, children: ReactNode) =>
    field(name, label, <select className={inputClass} {...control(name, false)}>{children}</select>);

  const number = (name: DraftField, label: string, placeholder: string, hint: string) =>
    field(
      name,
      label,
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder={placeholder}
        className={inputClass}
        {...control(name, true)}
      />,
      hint,
    );

  const percent = (name: DraftField, label: string, hint: string) =>
    field(
      name,
      label,
      <div className="relative">
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className={`${inputClass} pr-8`}
          {...control(name, true)}
        />
        <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-stone-500">
          %
        </span>
      </div>,
      hint,
    );

  return (
    <fieldset className={card}>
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
              maxLength={LIMITS.maxLabelLength}
              className={inputClass}
              {...control("label", false)}
            />,
          )}
        </div>
        {canRemove && (
          <button
            type="button"
            onClick={() => onRemove(draft.id)}
            className="mt-7 rounded-lg px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900"
          >
            Remove<span className="sr-only"> line {index + 1}</span>
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {select("modelId", "Current model", MODEL_OPTIONS)}
        {select("taskType", "Task type", TASK_OPTIONS)}
        {select("quality", "Quality you need", QUALITY_OPTIONS)}
        {number("requestsPerMonth", "Requests per month", "40,000 or 40k", "You can type 40k or 1.5M.")}
        {number("avgInputTokens", "Avg input tokens per request", "3,000", "Prompt + context. 1,000 tokens ≈ 750 words.")}
        {number("avgOutputTokens", "Avg output tokens per request", "350", "Length of a typical response.")}
        {percent(
          "cacheablePrefixPercent",
          "Repeated prefix share",
          "Share of each prompt that is the same every time (system prompt, shared docs).",
        )}
        {percent(
          "batchablePercent",
          "Can wait up to 24 hours",
          "Share of requests that don't need an instant answer (nightly jobs, backfills).",
        )}
      </div>
    </fieldset>
  );
});
