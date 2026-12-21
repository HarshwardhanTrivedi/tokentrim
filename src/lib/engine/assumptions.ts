import type { TaskType } from "../types";

/**
 * Every assumption the engine makes lives here, so the report and the docs can quote them.
 */

/** Meterline's committed-capacity discount, applied last to whatever spend remains. */
export const COMMITTED_DISCOUNT = 0.2;

/** Most providers only cache prefixes of at least this many tokens. Shorter prefixes earn nothing. */
export const MIN_CACHEABLE_PREFIX_TOKENS = 1024;

/**
 * Share of cached-prefix tokens billed as cache writes rather than reads.
 * Caches expire after minutes, so some requests re-write the prefix. 1 in 20 is a moderate,
 * deliberately non-optimistic guess for steady production traffic.
 */
export const CACHE_WRITE_SHARE = 0.05;

/**
 * Share of requests we assume are "easy" enough to route to a cheaper model when the user insists
 * on frontier quality. Based on the idea that short, routine turns dominate most traffic; kept
 * conservative so we don't promise savings we can't defend.
 */
export const ROUTABLE_SHARE: Record<TaskType, number> = {
  chat: 0.3,
  classification: 0.3,
  summarisation: 0.2,
  rag: 0.25,
  code: 0.15,
  agentic: 0.1,
};

/** How many qualifying models the report lists per workload. */
export const TOP_OPTIONS = 3;

/** Savings below this per month are reported as "already efficient". */
export const EFFICIENT_THRESHOLD_USD = 50;

/** Savings above this per month get the Meterline call-to-action. */
export const HIGH_SAVINGS_THRESHOLD_USD = 1000;
