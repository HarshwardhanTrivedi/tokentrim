import { createHash } from "node:crypto";
import type { Db } from "./db";

/**
 * Limits that live in Postgres, so every server instance shares one count.
 */

export interface Limit {
  /** What is being limited, e.g. "lead:ip". */
  name: string;
  /** Who: an IP or an email address. Hashed before it is stored. */
  who: string;
  max: number;
  windowSeconds: number;
}

/** The usual pair: a per-minute and a per-day limit for one IP. */
export const perIp = (name: string, who: string, perMinute: number, perDay: number): Limit[] => [
  { name, who, max: perMinute, windowSeconds: 60 },
  { name, who, max: perDay, windowSeconds: 86_400 },
];

/** Counts one hit against every limit, all at once. False if any of them is over. */
export async function takeHits(db: Db, limits: Limit[], now = Date.now()): Promise<boolean> {
  const counts = await Promise.all(
    limits.map(async ({ name, who, max, windowSeconds }) => {
      const windowMs = windowSeconds * 1000;
      const start = new Date(Math.floor(now / windowMs) * windowMs).toISOString();
      const key = createHash("sha256").update(`${name}:${windowSeconds}:${who}`).digest("base64url");
      const [row] = await db.query(
        `insert into rate_limits (key, window_start, hits) values ($1, $2::text::timestamptz, 1)
         on conflict (key, window_start) do update set hits = rate_limits.hits + 1
         returning hits`,
        [key, start],
      );
      return Number(row.hits) <= max;
    }),
  );
  return counts.every(Boolean);
}

/** Drops counters nobody needs any more. */
export async function purgeOldHits(db: Db, now = Date.now()) {
  await db.query(`delete from rate_limits where window_start < $1::text::timestamptz`, [
    new Date(now - 2 * 86_400_000).toISOString(),
  ]);
}

export const utcDay = (now: number) => new Date(now).toISOString().slice(0, 10);

/**
 * Reserves a call's worst-case cost against today's cap, in one atomic statement, so calls
 * arriving together can't each see room for themselves. False means the cap is reached.
 */
export async function reserveSpend(db: Db, usd: number, capUsd: number, now = Date.now()) {
  if (usd > capUsd) return false;
  const rows = await db.query(
    `insert into llm_spend (day, spent_usd) values ($1::text::date, $2)
     on conflict (day) do update set spent_usd = llm_spend.spent_usd + excluded.spent_usd
       where llm_spend.spent_usd + excluded.spent_usd <= $3
     returning spent_usd`,
    [utcDay(now), usd, capUsd],
  );
  return rows.length > 0;
}

/** Replaces a reservation with what the call really cost. Pass the same `now` as the reserve. */
export async function settleSpend(db: Db, reservedUsd: number, actualUsd: number, now: number) {
  await db.query(
    `update llm_spend set spent_usd = greatest(0, spent_usd + $2) where day = $1::text::date`,
    [utcDay(now), actualUsd - reservedUsd],
  );
}
