import nodemailer from "nodemailer";
import { EFFICIENT_THRESHOLD_USD } from "../engine/assumptions";
import type { Report } from "../engine/optimize";
import { formatUsd } from "../labels";
import { SITE_NAME } from "../site";
import type { Lead } from "./schema";

interface Message {
  subject: string;
  text: string;
  html: string;
}

/**
 * The transactional email. It contains only our own words, computed amounts and our own link,
 * never anything the visitor typed, so the form can't be used to send someone else's message.
 */
export function reportEmail(kind: Lead["kind"], report: Report, url: string): Message {
  const efficient = report.verdict === "already-efficient";
  const lead = efficient
    ? `Your LLM setup is already efficient: we found less than $${EFFICIENT_THRESHOLD_USD} a month to save.`
    : `You spend about ${formatUsd(report.currentMonthly)} a month on LLM APIs and could spend ${formatUsd(report.optimisedMonthly)}. That is ${formatUsd(report.savingAnnual)} a year.`;
  const next =
    kind === "price-alert"
      ? "You asked to hear when prices drop for your stack. We'll email you when that changes your result."
      : report.verdict === "high-savings"
        ? "At this volume Meterline can capture these savings for you, and will follow up at this address."
        : "The report lists the change to make for each workload.";
  const why = `You got this because this address was entered on ${SITE_NAME}. If that wasn't you, ignore it.`;
  return {
    subject: efficient
      ? "Your LLM cost report: already efficient"
      : `Your LLM cost report: ${formatUsd(report.savingAnnual)} a year to save`,
    text: [lead, next, `Your report: ${url}`, why].join("\n\n"),
    html: `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#1c1917;max-width:520px">
<p>${lead}</p><p>${next}</p>
<p><a href="${url}" style="display:inline-block;background:#047857;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">Open your report</a></p>
<p style="font-size:13px;color:#57534e">${url}</p>
<p style="font-size:13px;color:#57534e">${why}</p></div>`,
  };
}

interface MailEnv {
  gmailUser?: string;
  gmailAppPassword?: string;
  resendApiKey?: string;
  from?: string;
}

export function mailEnv(): MailEnv {
  return {
    gmailUser: process.env.GMAIL_USER?.trim(),
    // Google shows app passwords in groups of four with spaces; the spaces aren't part of it.
    gmailAppPassword: process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, ""),
    resendApiKey: process.env.RESEND_API_KEY,
    from: process.env.EMAIL_FROM,
  };
}

type Transport = Pick<ReturnType<typeof nodemailer.createTransport>, "sendMail">;

/**
 * Sends through a Gmail account with an app password: free, and unlike Resend without a
 * domain it can reach any address. Falls back to Resend when Gmail isn't configured.
 * False on any failure: the lead is already saved and the link still works.
 */
export async function deliverEmail(
  to: string,
  message: Message,
  env: MailEnv = mailEnv(),
  deps: { transport?: (user: string, pass: string) => Transport; fetcher?: typeof fetch } = {},
): Promise<boolean> {
  if (!env.gmailUser || !env.gmailAppPassword) {
    return sendEmail(to, message, { apiKey: env.resendApiKey, from: env.from }, deps.fetcher);
  }
  const transport =
    deps.transport ??
    ((user: string, pass: string) =>
      nodemailer.createTransport({
        service: "gmail",
        auth: { user, pass },
        connectionTimeout: 8_000,
        socketTimeout: 8_000,
      }));
  try {
    await transport(env.gmailUser, env.gmailAppPassword).sendMail({
      from: { name: SITE_NAME, address: env.gmailUser },
      to,
      ...message,
    });
    return true;
  } catch (error) {
    const code = (error as { code?: unknown; responseCode?: unknown }) ?? {};
    console.error("Gmail could not send an email:", code.code ?? "", code.responseCode ?? "");
    return false;
  }
}

/** Sends through Resend. False on any failure: the lead is already saved and the link still works. */
export async function sendEmail(
  to: string,
  message: Message,
  env: { apiKey?: string; from?: string },
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  if (!env.apiKey) return false;
  try {
    const res = await fetcher("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.from || `${SITE_NAME} <onboarding@resend.dev>`,
        to: [to],
        ...message,
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) console.error("Resend refused an email:", res.status);
    return res.ok;
  } catch (error) {
    console.error("Resend could not be reached:", error instanceof Error ? error.name : "unknown");
    return false;
  }
}
