"use client";

import { useId, useRef, useState } from "react";
import type { Report } from "@/lib/engine/optimize";
import { formatUsd } from "@/lib/labels";
import { LEAD_LIMITS, SPEND_BANDS } from "@/lib/reports/schema";
import { SITE_NAME } from "@/lib/site";
import type { WorkloadLine } from "@/lib/types";
import { card, inputClass, primaryButton, secondaryButton } from "../ui";
import { messageOf, postJson } from "./postJson";

/**
 * Everything that leaves the browser: a public link, and the report by email. The report is
 * saved once, the first time either is asked for. Mount with a key per calculation.
 */

const ERROR_TEXT: Record<string, string> = {
  saving_unavailable: "Saving is switched off right now. Your report above still works.",
};
const FALLBACK_ERROR = "That didn't work. Check your connection and try again.";

const post = <T,>(path: string, body: unknown) => postJson<T>(path, body, ERROR_TEXT, FALLBACK_ERROR);

const labelClass = "mb-1 block text-sm font-medium text-stone-800";

interface Saved {
  id: string;
  url: string;
}

export function SaveReport({ report, lines }: { report: Report; lines: WorkloadLine[] }) {
  const efficient = report.verdict === "already-efficient";
  const fieldId = useId();
  const saving = useRef<Promise<Saved> | null>(null);
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState<"link" | "email" | null>(null);
  const [linkError, setLinkError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [sentTo, setSentTo] = useState<{ email: string; emailed: boolean } | null>(null);

  const save = () => {
    saving.current ??= post<Saved>("/api/reports", { lines }).catch((e) => {
      saving.current = null; // let the next click try again
      throw e;
    });
    return saving.current;
  };

  const createLink = async () => {
    setBusy("link");
    setLinkError("");
    try {
      setLink((await save()).url);
    } catch (e) {
      setLinkError(messageOf(e, FALLBACK_ERROR));
    } finally {
      setBusy(null);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setLinkError("");
    } catch {
      setLinkError("Your browser blocked copying. Select the link and copy it instead.");
    }
  };

  const sendEmail = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy("email");
    setEmailError("");
    try {
      const saved = await save();
      const { emailed } = await post<{ emailed: boolean }>("/api/leads", {
        ...form,
        spendBand: form.spendBand || null,
        reportId: saved.id,
        kind: efficient ? "price-alert" : "report",
      });
      setLink(saved.url);
      setSentTo({ email: form.email, emailed });
    } catch (err) {
      setEmailError(messageOf(err, FALLBACK_ERROR));
    } finally {
      setBusy(null);
    }
  };

  const shareText = efficient
    ? `I checked our LLM setup on ${SITE_NAME} and it's already efficient. What about yours?`
    : `We could cut our LLM API bill by ${formatUsd(report.savingAnnual)} a year. Here's the breakdown:`;
  const encodedLink = encodeURIComponent(link);

  return (
    <div id="save-report" className="relative grid scroll-mt-20 gap-5 lg:grid-cols-2">
      <section className={card}>
        <h3 className="text-lg font-semibold text-stone-900">
          {efficient ? "Tell me when prices drop for my stack" : "Email me this report"}
        </h3>
        {sentTo ? (
          <p role="status" className="mt-3 text-stone-800">
            {sentTo.emailed
              ? `Sent to ${sentTo.email}. If it isn't there in a minute, check spam.`
              : "You're on the list, but the email didn't send. Keep the public link on this page to get back to your report."}
          </p>
        ) : (
          <form onSubmit={sendEmail} className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor={`${fieldId}-email`} className={labelClass}>
                Work email
              </label>
              <input
                id={`${fieldId}-email`}
                name="email"
                type="email"
                required
                maxLength={LEAD_LIMITS.email}
                autoComplete="email"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-company`} className={labelClass}>
                Company (optional)
              </label>
              <input
                id={`${fieldId}-company`}
                name="company"
                maxLength={LEAD_LIMITS.text}
                autoComplete="organization"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-role`} className={labelClass}>
                Role (optional)
              </label>
              <input
                id={`${fieldId}-role`}
                name="role"
                maxLength={LEAD_LIMITS.text}
                autoComplete="organization-title"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`${fieldId}-band`} className={labelClass}>
                Monthly LLM spend (optional)
              </label>
              <select id={`${fieldId}-band`} name="spendBand" defaultValue="" className={inputClass}>
                <option value="">Prefer not to say</option>
                {Object.entries(SPEND_BANDS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            {/* Honeypot: hidden from people, tempting to bots. */}
            <div aria-hidden className="hidden">
              <input name="website" tabIndex={-1} autoComplete="off" />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={busy !== null}
                className={`${primaryButton} w-full py-3 text-base`}
              >
                {busy === "email"
                  ? "Sending…"
                  : efficient
                    ? "Tell me when prices drop"
                    : "Email me the report"}
              </button>
              <p role="alert" className="mt-2 text-sm text-red-700">
                {emailError}
              </p>
              <p className="text-xs text-stone-600">
                We keep these details so Meterline can follow up. They never appear on the public link.
              </p>
            </div>
          </form>
        )}
      </section>

      <section className={card}>
        <h3 className="text-lg font-semibold text-stone-900">Share it with your team</h3>
        <p className="mt-1 text-sm text-stone-700">
          Anyone with the link sees the models, volumes and savings. Your email, company and the
          names you gave each workload are left out.
        </p>
        {link ? (
          <div className="mt-4 flex flex-col gap-3">
            <label htmlFor={`${fieldId}-link`} className="text-sm font-medium text-stone-800">
              Public link
            </label>
            <div className="flex gap-2">
              <input
                id={`${fieldId}-link`}
                readOnly
                value={link}
                onFocus={(e) => e.target.select()}
                className={`${inputClass} min-w-0`}
              />
              <button type="button" onClick={copy} className={secondaryButton}>
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                className={secondaryButton}
                target="_blank"
                rel="noreferrer"
                href={`https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodedLink}`}
              >
                Post on X
              </a>
              <a
                className={secondaryButton}
                target="_blank"
                rel="noreferrer"
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedLink}`}
              >
                Share on LinkedIn
              </a>
              <a className={secondaryButton} target="_blank" rel="noreferrer" href={link}>
                View public page
              </a>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={createLink}
            disabled={busy !== null}
            className={`${secondaryButton} mt-4`}
          >
            {busy === "link" ? "Creating…" : "Create a public link"}
          </button>
        )}
        <p role="alert" className="mt-2 text-sm text-red-700">
          {linkError}
        </p>
      </section>
    </div>
  );
}
