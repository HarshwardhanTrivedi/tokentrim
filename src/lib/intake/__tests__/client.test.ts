import { afterEach, describe, expect, it, vi } from "vitest";
import { callIntakeModel, IntakeCallError } from "../client";

const answer = { status: "not_a_workload", lines: [], sharedMonthlySpendUsd: 0, note: "" };

function reply(content: string | null, extra: object = {}, init: ResponseInit = {}) {
  const body = {
    choices: [{ finish_reason: "stop", message: { content }, ...extra }],
    usage: { prompt_tokens: 1500, completion_tokens: 200 },
  };
  return vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(body), init));
}

async function reasonFor(fetcher: typeof fetch) {
  const error = await callIntakeModel("key", "hello", fetcher).catch((e: unknown) => e);
  return error instanceof IntakeCallError ? error.reason : "no IntakeCallError";
}

describe("callIntakeModel", () => {
  afterEach(() => vi.restoreAllMocks());

  it("asks for strict JSON with every field required, and returns the answer with its usage", async () => {
    const fetcher = reply(JSON.stringify(answer));
    expect(await callIntakeModel("key", "hello there", fetcher)).toEqual({
      kind: "ok",
      output: answer,
      inputTokens: 1500,
      outputTokens: 200,
    });

    const sent = JSON.parse(String(fetcher.mock.calls[0][1]!.body));
    const { strict, schema } = sent.response_format.json_schema;
    const line = schema.properties.lines.items;
    expect(strict).toBe(true);
    for (const object of [schema, line]) {
      expect(object.additionalProperties).toBe(false);
      expect([...object.required].sort()).toEqual(Object.keys(object.properties).sort());
    }
  });

  it("reports cut-off, refused and malformed answers instead of passing them on", async () => {
    const kind = async (f: typeof fetch) => (await callIntakeModel("key", "hello", f)).kind;
    expect(await kind(reply('{"status":', { finish_reason: "length" }))).toBe("truncated");
    expect(await kind(reply(null, { message: { content: null, refusal: "no" } }))).toBe("refused");
    expect(await kind(reply("not json"))).toBe("unparsed");
  });

  it("tells a busy minute apart from a used-up day, a timeout and an outage", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const limited = (wait: string) => reply("", {}, { status: 429, headers: { "retry-after": wait } });
    expect(await reasonFor(limited("20"))).toBe("busy");
    expect(await reasonFor(limited("3600"))).toBe("daily_limit");
    expect(await reasonFor(reply("", {}, { status: 500 }))).toBe("failed");
    const timeout = vi.fn<typeof fetch>().mockRejectedValue(new DOMException("slow", "TimeoutError"));
    expect(await reasonFor(timeout)).toBe("timeout");
  });
});
