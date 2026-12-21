import { getDb } from "@/lib/db";
import { clientIp, fail, parseBody, withinLimits } from "@/lib/http";
import { perIp } from "@/lib/limits";
import { MAX_REPORT_BYTES, SaveReportSchema } from "@/lib/reports/schema";
import { saveReport } from "@/lib/reports/store";
import { reportUrl } from "@/lib/site";

/** POST /api/reports  { lines }  ->  { id, url }. Saves a workload and gives it a public link. */
export async function POST(request: Request) {
  const db = getDb();
  if (!db) return fail(503, "saving_unavailable");

  const body = await parseBody(request, SaveReportSchema, MAX_REPORT_BYTES);
  if (!body.ok) return body.response;

  try {
    if (!(await withinLimits(db, perIp("report:ip", clientIp(request.headers), 5, 50)))) {
      return fail(429, "rate_limited");
    }
    const id = await saveReport(db, body.data.lines);
    return Response.json({ id, url: reportUrl(id) });
  } catch (error) {
    console.error("Could not save a report:", error);
    return fail(503, "saving_unavailable");
  }
}
