/** A failed request, carrying a message that is safe to show the visitor. */
export class RequestError extends Error {}

/** The error codes every route can return. */
const COMMON_ERRORS: Record<string, string> = {
  rate_limited: "That's a lot of tries in a short time. Wait a minute and try again.",
};

/**
 * POSTs JSON and returns the parsed reply. Any failure (network, bad status, unreadable body)
 * throws a RequestError: the server's message if it sent one, else the text for its error code,
 * else the fallback.
 */
export async function postJson<T>(
  path: string,
  body: unknown,
  errorText: Record<string, string>,
  fallback: string,
): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok || !data) {
    const code = data?.error;
    throw new RequestError(data?.message ?? errorText[code] ?? COMMON_ERRORS[code] ?? fallback);
  }
  return data as T;
}

export const messageOf = (error: unknown, fallback: string) =>
  error instanceof RequestError ? error.message : fallback;
