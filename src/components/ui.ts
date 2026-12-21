import type { CSSProperties } from "react";

/** Class strings shared by every page, so buttons, fields and cards look the same everywhere. */

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2";
const pill = `inline-flex items-center justify-center rounded-full font-semibold transition ${focusRing} disabled:cursor-not-allowed disabled:opacity-60`;

/** On light backgrounds. */
export const primaryButton = `${pill} bg-emerald-700 px-5 py-2.5 text-sm text-white shadow-sm hover:bg-emerald-800 focus-visible:outline-emerald-700`;

/** On dark backgrounds: a bright button with a soft glow. */
export const neonButton = `${pill} bg-emerald-400 px-5 py-2.5 text-sm text-stone-950 shadow-[0_0_24px_-4px_rgba(52,211,153,0.7)] hover:bg-emerald-300 hover:shadow-[0_0_32px_-2px_rgba(52,211,153,0.85)] focus-visible:outline-emerald-300`;

export const secondaryButton = `${pill} border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-50 focus-visible:outline-emerald-700`;

export const inputClass =
  "w-full rounded-lg border border-stone-400 bg-white px-3 py-2 text-base text-stone-900 shadow-xs " +
  "focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 " +
  "aria-invalid:border-red-600 aria-invalid:ring-red-600/20";

export const card = "rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7";

/** The small uppercase label above a heading ("Step 1", "How it works"). */
export const eyebrow = "font-semibold tracking-wider text-emerald-800 uppercase";

/** Delay for the CSS animations that read `--d`. */
export const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
