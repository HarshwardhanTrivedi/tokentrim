import "server-only";
import { cache } from "react";
import { getDb } from "../db";
import { buildReport, type Report } from "../engine/optimize";
import { formatUsd } from "../labels";
import { ReportIdSchema } from "./schema";
import { getPublicLines } from "./store";

/** The one-line summary used as the shared page's title and preview text. */
export function reportHeadline(report: Report): string {
  return report.verdict === "already-efficient"
    ? "This LLM setup is already efficient"
    : `This team could save ${formatUsd(report.savingAnnual)} a year on LLM APIs`;
}

/** A saved report as the public may see it. Cached per request: metadata and page share one read. */
export const loadPublicReport = cache(async (id: string) => {
  const db = getDb();
  if (!db || !ReportIdSchema.safeParse(id).success) return null;
  const lines = await getPublicLines(db, id);
  return lines && { lines, report: buildReport(lines) };
});
