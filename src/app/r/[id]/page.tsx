import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReportView } from "@/components/calculator/ReportView";
import { formatUsd } from "@/lib/labels";
import { loadPublicReport } from "@/lib/reports/load";

type Props = PageProps<"/r/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const saved = await loadPublicReport(id);
  // Link previews still work; search engines shouldn't list someone's usage.
  const robots = { index: false };
  if (!saved) return { title: "Report not found · TokenTrim", robots };

  const { report } = saved;
  const title =
    report.verdict === "already-efficient"
      ? "This LLM setup is already efficient"
      : `This team could save ${formatUsd(report.savingAnnual)} a year on LLM APIs`;
  const description = `From ${formatUsd(report.currentMonthly)} to ${formatUsd(report.optimisedMonthly)} a month. See which changes do it, then check your own bill for free.`;
  return {
    title: `${title} · TokenTrim`,
    description,
    robots,
    openGraph: { title, description, url: `/r/${id}`, siteName: "TokenTrim", type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

function CheckYours() {
  return (
    <Link
      href="/"
      className="inline-block rounded-lg bg-emerald-700 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
    >
      Check your own bill
    </Link>
  );
}

async function SavedReport({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const saved = await loadPublicReport(id);
  if (!saved) notFound();
  return <ReportView report={saved.report} lines={saved.lines} audience="public" />;
}

export default function ReportPage({ params }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="text-sm font-semibold tracking-wide text-emerald-700">
          TokenTrim
        </Link>
        <CheckYours />
      </header>

      <Suspense
        fallback={
          <p role="status" className="min-h-screen text-stone-600">
            Loading the report…
          </p>
        }
      >
        <SavedReport params={params} />
      </Suspense>

      <section className="rounded-2xl border border-stone-200 bg-white p-6 text-center sm:p-10">
        <h2 className="text-2xl font-semibold text-stone-900">What should your LLM bill be?</h2>
        <p className="mx-auto mt-2 mb-5 max-w-xl text-stone-700">
          Describe what you run and get a report like this one. It&apos;s free and there&apos;s no
          sign-up.
        </p>
        <CheckYours />
      </section>
    </main>
  );
}
