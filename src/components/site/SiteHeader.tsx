import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "./Logo";

export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-stone-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-md text-base font-semibold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400"
        >
          <LogoMark />
          TokenTrim
        </Link>
        {children}
      </div>
    </header>
  );
}

/** For light backgrounds. */
export const primaryButton =
  "inline-flex items-center justify-center rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

/** For dark backgrounds: a bright button with a soft glow. */
export const neonButton =
  "inline-flex items-center justify-center rounded-full bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-stone-950 shadow-[0_0_24px_-4px_rgba(52,211,153,0.7)] transition hover:bg-emerald-300 hover:shadow-[0_0_32px_-2px_rgba(52,211,153,0.85)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300";
