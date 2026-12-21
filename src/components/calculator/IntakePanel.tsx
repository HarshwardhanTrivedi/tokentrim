"use client";

import { useId, useState } from "react";
import type { DraftField, DraftLine } from "@/lib/workload/draft";
import { MAX_INTAKE_CHARS, MIN_INTAKE_CHARS } from "@/lib/intake/schema";
import { MODELS } from "@/lib/pricing/catalog";

/**
 * Plain-English intake. The visitor describes their usage, the server turns it into draft
 * lines, and nothing reaches the form until they press "Use these lines". Any failure leaves
 * the manual form exactly as it was.
 */

export interface IntakeApplied {
  drafts: DraftLine[];
  inferred: Record<string, DraftField[]>;
  hasInvalid: boolean;
}

interface Review extends IntakeApplied {
  note: string;
  truncated: boolean;
}

const ERROR_TEXT: Record<string, string> = {
  ai_unavailable: "The plain-English reader is switched off right now. The form below works the same.",
  ai_paused_today: "The plain-English reader has hit its daily limit. Please use the form below.",
  ai_busy: "The plain-English reader is busy. Wait a minute and try again, or use the form below.",
  ai_timeout: "The plain-English reader took too long. Try again, or use the form below.",
  ai_error: "The plain-English reader isn't responding. Please use the form below.",
  rate_limited: "That's a lot of tries in a short time. Wait a minute, or use the form below.",
  not_a_workload:
    "That doesn't read like LLM API usage. Try naming the model, what it does and roughly how many calls you make.",
  too_long: `Please keep it under ${MAX_INTAKE_CHARS} characters.`,
};
const FALLBACK_ERROR = "I couldn't read that one. Try rewording it, or fill in the form below.";

const EXAMPLE =
  "We run a support chatbot on GPT-6.3 Astra, about 40k conversations a month with a long system prompt. " +
  "We also tag every incoming ticket with Claude Sonnet 5.5, roughly 200,000 a month, and that can run overnight.";

const modelName = (id: string) => MODELS.find((m) => m.id === id)?.displayName ?? id;

export function IntakePanel({ onApply }: { onApply: (result: IntakeApplied) => void }) {
  const textId = useId();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [review, setReview] = useState<Review | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < MIN_INTAKE_CHARS) {
      setError("Describe your usage in a sentence or two first.");
      return;
    }
    setBusy(true);
    setError("");
    setReview(null);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message ?? ERROR_TEXT[data.error] ?? FALLBACK_ERROR);
        return;
      }
      setReview({
        drafts: data.drafts,
        inferred: data.inferred,
        hasInvalid: Object.keys(data.invalid ?? {}).length > 0,
        note: data.note,
        truncated: data.truncated,
      });
    } catch {
      setError(FALLBACK_ERROR);
    } finally {
      setBusy(false);
    }
  };

  const guessedCount = review
    ? Object.values(review.inferred).reduce((n, fields) => n + fields.length, 0)
    : 0;

  return (
    <section
      aria-labelledby={`${textId}-heading`}
      className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-sm sm:p-7"
    >
      <p className="text-xs font-semibold tracking-wider text-emerald-800 uppercase">Step 1 · optional</p>
      <h2 id={`${textId}-heading`} className="mt-1 text-xl font-semibold text-stone-950">
        Describe it in plain English
      </h2>
      <p className="mt-1 text-sm text-stone-700">
        I&apos;ll fill in the form for you and mark anything I had to guess. You check it before
        anything is calculated.
      </p>

      <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
        <label htmlFor={textId} className="sr-only">
          Your LLM usage in your own words
        </label>
        <textarea
          id={textId}
          rows={4}
          maxLength={MAX_INTAKE_CHARS}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={EXAMPLE}
          className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 text-xs text-stone-600">
            <span>
              {text.length}/{MAX_INTAKE_CHARS}
            </span>
            {text === "" && (
              <button
                type="button"
                onClick={() => setText(EXAMPLE)}
                className="font-medium text-emerald-800 underline underline-offset-2 hover:text-emerald-900"
              >
                Use the example
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-stone-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:cursor-wait disabled:opacity-70"
          >
            {busy ? "Reading…" : "Fill the form for me"}
          </button>
        </div>
      </form>

      <div role="status" aria-live="polite" className="mt-3 text-sm">
        {error && <p className="text-red-700">{error}</p>}
        {review && (
          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="font-medium text-stone-900">
              I read {review.drafts.length} {review.drafts.length === 1 ? "workload" : "workloads"}
              {guessedCount > 0 ? `, and guessed ${guessedCount} ${guessedCount === 1 ? "value" : "values"}.` : "."}
            </p>
            <ul className="mt-2 list-disc pl-5 text-stone-700">
              {review.drafts.map((d) => (
                <li key={d.id}>
                  {d.label}: {modelName(d.modelId)}, {d.requestsPerMonth} requests a month
                </li>
              ))}
            </ul>
            {review.note && <p className="mt-2 text-stone-600">{review.note}</p>}
            {review.truncated && (
              <p className="mt-2 text-stone-600">I kept the first 10; the calculator takes 10 at most.</p>
            )}
            <p className="mt-2 text-stone-600">
              Using these replaces the lines in the form. Guessed fields are marked so you can check them.
            </p>
            <div className="mt-3 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  onApply(review);
                  setReview(null);
                  setText("");
                }}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Use these lines
              </button>
              <button
                type="button"
                onClick={() => setReview(null)}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50"
              >
                Discard
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
