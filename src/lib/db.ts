import "server-only";
import postgres from "postgres";

/** The one database call the app needs. Tests pass an in-process Postgres with the same shape. */
export interface Db {
  query(text: string, params: (string | number | null)[]): Promise<Record<string, unknown>[]>;
}

let db: Db | null = null;

/**
 * The shared Postgres connection, or null when DATABASE_URL isn't set. Callers treat null as
 * "saving is switched off", so the calculator still runs without a database.
 */
export function getDb(): Db | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!db) {
    // prepare: false keeps this working behind transaction poolers (Neon, Supabase).
    const sql = postgres(url, { max: 3, idle_timeout: 20, connect_timeout: 10, prepare: false });
    db = { query: async (text, params) => [...(await sql.unsafe(text, params))] };
  }
  return db;
}
