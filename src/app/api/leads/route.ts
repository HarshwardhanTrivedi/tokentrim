import { getDb } from "@/lib/db";
import { buildReport } from "@/lib/engine/optimize";
import { fail, readJson } from "@/lib/http";
import { clientIp } from "@/lib/intake/guard";
import { purgeOldHits, takeHits } from "@/lib/limits";
import { reportEmail, sendEmail } from "@/lib/reports/email";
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

  const body = await readJson(request, MAX_LEAD_BYTES);
  const input = LeadSchema.safeParse(body);
  if (!input.success) return fail(400, "bad_input", { message: input.error.issues[0]?.message });
  // Honeypot: people never see this field. Tell bots it worked so they don't adapt.
  if ((body as { website?: unknown }).website) return Response.json({ emailed: true });
  const lead = input.data;

  try {
    const who = clientIp(request.headers);
    const allowed = await takeHits(db, [
      { name: "lead:ip", who, max: 3, windowSeconds: 60 },
      { name: "lead:ip", who, max: 20, windowSeconds: 86_400 },
      // Stops someone using the form to flood another person's inbox.
      { name: "lead:email", who: lead.email, max: 3, windowSeconds: 86_400 },
    ]);
    if (!allowed) return fail(429, "rate_limited");
    await purgeOldHits(db);

    const lines = await getPublicLines(db, lead.reportId);
    const leadId = lines && (await saveLead(db, lead));
    if (!leadId) return fail(404, "report_not_found");

    const emailed = await sendEmail(
      lead.email,
      reportEmail(lead.kind, buildReport(lines), reportUrl(lead.reportId)),
      { apiKey: process.env.RESEND_API_KEY, from: process.env.EMAIL_FROM },
    );
    await markLeadEmail(db, leadId, emailed ? "sent" : "failed");
    return Response.json({ emailed });
  } catch (error) {
    console.error("Could not save a lead:", error);
    return fail(503, "saving_unavailable");
  }
}
