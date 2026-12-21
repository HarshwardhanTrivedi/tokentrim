export const SITE_NAME = "TokenTrim";
export const SITE_TAGLINE = "find out what your LLM bill should be";

/**
 * The site's own address, for links in emails and share previews. Read from the environment,
 * never from the request's Host header, which a caller can forge.
 */
export function siteUrl(): string {
  const explicit = process.env.SITE_URL?.trim().replace(/\/+$/, "");
  if (explicit) return explicit;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}

export const reportUrl = (id: string) => `${siteUrl()}/r/${id}`;
