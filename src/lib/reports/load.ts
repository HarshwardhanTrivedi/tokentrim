import "server-only";
import { cache } from "react";
import { getDb } from "../db";
import { buildReport } from "../engine/optimize";
import { ReportIdSchema } from "./schema";
import { getPublicLines } from "./store";

/** A saved report as the public may see it. Cached per request: metadata and page share one read. */
export const loadPublicReport = cache(async (id: string) => {
  const db = getDb();
  if (!db || !ReportIdSchema.safeParse(id).success) return null;
  const lines = await getPublicLines(db, id);
  return lines && { lines, report: buildReport(lines) };
});
