import { formatUsd } from "@/lib/labels";
import { loadPublicReport } from "@/lib/reports/load";
import { OG_SIZE, ogCard } from "@/lib/reports/og";

export const alt = "The saving this TokenTrim report found";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const saved = await loadPublicReport((await params).id);
  if (!saved) return ogCard({ over: "Find out what", big: "your LLM bill", under: "should be" });

  const { report } = saved;
  const now = `${formatUsd(report.currentMonthly)} a month today`;
  return report.verdict === "already-efficient"
    ? ogCard({ over: "This LLM setup is", big: "Already efficient", under: now })
    : ogCard({
        over: "This team could save",
        big: `${formatUsd(report.savingAnnual)}/yr`,
        under: `${now}, ${formatUsd(report.optimisedMonthly)} after`,
      });
}
