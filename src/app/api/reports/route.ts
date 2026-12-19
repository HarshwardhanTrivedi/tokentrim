import { getDb } from "@/lib/db";
import { fail, readJson } from "@/lib/http";
import { clientIp } from "@/lib/intake/guard";
import { takeHits } from "@/lib/limits";
import { MAX_REPORT_BYTES, SaveReportSchema } from "@/lib/reports/schema";
import { saveReport } from "@/lib/reports/store";
import { reportUrl } from "@/lib/site";

/** POST /api/reports  { lines }  ->  { id, url }. Saves a workload and gives it a public link. */
export async function POST(request: Request) {
  const db = getDb();
  if (!db) return fail(503, "saving_unavailable");

  const input = SaveReportSchema.safeParse(await readJson(request, MAX_REPORT_BYTES));
  if (!input.success) return fail(400, "bad_input");

  try {
    const who = clientIp(request.headers);
    const allowed = await takeHits(db, [
      { name: "report:ip", who, max: 5, windowSeconds: 60 },
      { name: "report:ip", who, max: 50, windowSeconds: 86_400 },
    ]);
    if (!allowed) return fail(429, "rate_limited");

    const id = await saveReport(db, input.data.lines);
    return Response.json({ id, url: reportUrl(id) });
  } catch (error) {
    console.error("Could not save a report:", error);
    return fail(503, "saving_unavailable");
  }
}
