import { describe, expect, it, vi } from "vitest";
import { buildReport } from "../../engine/optimize";
import type { WorkloadLine } from "../../types";
import { deliverEmail, reportEmail, sendEmail } from "../email";

const line: WorkloadLine = {
  id: "a",
  label: "<b>Click evil.test</b>",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 40_000,
  avgInputTokens: 3_000,
  avgOutputTokens: 350,
  taskType: "chat",
  quality: "good-enough",
  cacheablePrefixShare: 0.7,
  batchableShare: 0,
};
const url = "https://tokentrim.test/r/abcdefghijkl";

describe("report email", () => {
  it("links to the report and leaves out text the visitor typed", () => {
    const message = reportEmail("report", buildReport([line]), url);
    expect(message.text).toContain(url);
    expect(message.html).toContain(`href="${url}"`);
    expect(JSON.stringify(message)).not.toContain("evil.test");
  });

  it("doesn't promise savings to an efficient setup", () => {
    const message = reportEmail("price-alert", buildReport([{ ...line, requestsPerMonth: 10 }]), url);
    expect(message.subject).toContain("already efficient");
    expect(message.text).not.toContain("a year");
  });

  it("reports failure instead of throwing", async () => {
    const message = reportEmail("report", buildReport([line]), url);
    const down = vi.fn().mockRejectedValue(new TypeError("offline"));
    const refused = vi.fn().mockResolvedValue(new Response("", { status: 403 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendEmail("a@b.test", message, {}, down)).toBe(false);
    expect(down).not.toHaveBeenCalled();
    expect(await sendEmail("a@b.test", message, { apiKey: "k" }, down)).toBe(false);
    expect(await sendEmail("a@b.test", message, { apiKey: "k" }, refused)).toBe(false);
  });
});

describe("deliverEmail", () => {
  const message = { subject: "s", text: "t", html: "<p>t</p>" };
  const gmail = { gmailUser: "tokentrim@gmail.test", gmailAppPassword: "abcdabcdabcdabcd" };

  it("sends through Gmail when it is set up, from that address, without touching Resend", async () => {
    const sendMail = vi.fn().mockResolvedValue({});
    const transport = vi.fn(() => ({ sendMail }));
    const fetcher = vi.fn<typeof fetch>();
    const env = { ...gmail, resendApiKey: "k" };
    expect(await deliverEmail("a@b.test", message, env, { transport, fetcher })).toBe(true);
    expect(transport).toHaveBeenCalledWith(gmail.gmailUser, gmail.gmailAppPassword);
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: "a@b.test", from: { name: "TokenTrim", address: gmail.gmailUser } }),
    );
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("reports a Gmail failure as not sent, and uses Resend when Gmail isn't set up", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const sendMail = vi.fn().mockRejectedValue(Object.assign(new Error("no"), { code: "EAUTH" }));
    expect(await deliverEmail("a@b.test", message, gmail, { transport: () => ({ sendMail }) })).toBe(false);

    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("{}"));
    const env = { gmailUser: gmail.gmailUser, resendApiKey: "k" };
    expect(await deliverEmail("a@b.test", message, env, { fetcher })).toBe(true);
    expect(fetcher).toHaveBeenCalledOnce();
  });
});
