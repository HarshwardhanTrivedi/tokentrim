import { after } from "next/server";
import { getDb } from "@/lib/db";
import { buildReport } from "@/lib/engine/optimize";
import { clientIp, fail, parseBody, withinLimits } from "@/lib/http";
import { perIp } from "@/lib/limits";
import { deliverEmail, reportEmail } from "@/lib/reports/email";
import { LeadSchema, MAX_LEAD_BYTES } from "@/lib/reports/schema";
import { getPublicLines, markLeadEmail, saveLead } from "@/lib/reports/store";
import { reportUrl } from "@/lib/site";

/**
 * POST /api/leads  { reportId, kind, email, company?, role?, spendBand?, website }  ->  { emailed }
 *
 * The lead is saved before the email is tried, so a mail outage never loses one.
 */
export async function POST(request: Request) {
  const db = getDb();
  if (!db) return fail(503, "saving_unavailable");

  const body = await parseBody(request, LeadSchema, MAX_LEAD_BYTES);
  if (!body.ok) return body.response;
  // Honeypot: people never see this field. Tell bots it worked so they don't adapt.
  if ((body.raw as { website?: unknown }).website) return Response.json({ emailed: true });
  const lead = body.data;

  try {
    const allowed = await withinLimits(db, [
      ...perIp("lead:ip", clientIp(request.headers), 3, 20),
      // Stops someone using the form to flood another person's inbox.
      { name: "lead:email", who: lead.email, max: 3, windowSeconds: 86_400 },
    ]);
    if (!allowed) return fail(429, "rate_limited");

    const lines = await getPublicLines(db, lead.reportId);
    const leadId = lines && (await saveLead(db, lead));
    if (!leadId) return fail(404, "report_not_found");

    const emailed = await deliverEmail(
      lead.email,
      reportEmail(lead.kind, buildReport(lines), reportUrl(lead.reportId)),
    );
    after(() =>
      markLeadEmail(db, leadId, emailed ? "sent" : "failed").catch((error) =>
        console.error("Could not record the email status:", error),
      ),
    );
    return Response.json({ emailed });
  } catch (error) {
    console.error("Could not save a lead:", error);
    return fail(503, "saving_unavailable");
  }
}
