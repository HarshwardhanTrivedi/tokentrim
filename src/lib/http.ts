import { after } from "next/server";
import type { z } from "zod";
import type { Db } from "./db";
import { type Limit, purgeOldHits, takeHits } from "./limits";

/** Small helpers shared by the route handlers. */

export const fail = (status: number, error: string, extra: Record<string, unknown> = {}) =>
  Response.json({ error, ...extra }, { status });

type Body<S extends z.ZodType> =
  | { ok: true; data: z.output<S>; raw: unknown }
  | { ok: false; response: Response };

/**
 * Reads and validates a JSON body: 413 when it is over maxBytes, 400 when it isn't JSON or
 * doesn't match the schema. `raw` is the parsed JSON before the schema stripped anything.
 */
export async function parseBody<S extends z.ZodType>(
  request: Request,
  schema: S,
  maxBytes: number,
): Promise<Body<S>> {
  const tooLong = { ok: false, response: fail(413, "too_long") } as const;
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return tooLong;
  const text = await request.text();
  if (Buffer.byteLength(text) > maxBytes) return tooLong;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, response: fail(400, "bad_input") };
  }
  const result = schema.safeParse(raw);
  return result.success
    ? { ok: true, data: result.data, raw }
    : { ok: false, response: fail(400, "bad_input", { message: result.error.issues[0]?.message }) };
}

/** Reads the caller's IP from the proxy header Vercel sets. Falls back to one shared bucket. */
export function clientIp(headers: Headers): string {
  const first = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return first || headers.get("x-real-ip") || "unknown";
}

/** Counts this request against its limits, then clears expired counters after responding. */
export async function withinLimits(db: Db, limits: Limit[]): Promise<boolean> {
  const allowed = await takeHits(db, limits);
  after(() =>
    purgeOldHits(db).catch((error) => console.error("Could not clear old rate limits:", error)),
  );
  return allowed;
}
