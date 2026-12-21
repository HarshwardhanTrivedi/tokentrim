import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReportView } from "@/components/calculator/ReportView";
import { SiteHeader } from "@/components/site/SiteHeader";
import { card, primaryButton } from "@/components/ui";
import { formatUsd } from "@/lib/labels";
import { loadPublicReport, reportHeadline } from "@/lib/reports/load";
import { SITE_NAME } from "@/lib/site";

type Props = PageProps<"/r/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const saved = await loadPublicReport(id);
  // Link previews still work; search engines shouldn't list someone's usage.
  const robots = { index: false };
  if (!saved) return { title: "Report not found", robots };

  const { report } = saved;
  const title = reportHeadline(report);
  const description = `From ${formatUsd(report.currentMonthly)} to ${formatUsd(report.optimisedMonthly)} a month. See which changes do it, then check your own bill for free.`;
  return {
    title,
    description,
    robots,
    openGraph: { title, description, url: `/r/${id}`, siteName: SITE_NAME, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

function CheckYours() {
  return (
    <Link href="/" className={primaryButton}>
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
    <>
      <SiteHeader>
        <CheckYours />
      </SiteHeader>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
        <Suspense
          fallback={
            <p role="status" className="min-h-screen text-stone-600">
              Loading the report…
            </p>
          }
        >
          <SavedReport params={params} />
        </Suspense>

        <section className={`${card} text-center sm:p-10`}>
          <h2 className="text-2xl font-semibold text-stone-900">What should your LLM bill be?</h2>
          <p className="mx-auto mt-2 mb-5 max-w-xl text-stone-700">
            Describe what you run and get a report like this one. It&apos;s free and there&apos;s no
            sign-up.
          </p>
          <CheckYours />
        </section>
      </main>
    </>
  );
}
