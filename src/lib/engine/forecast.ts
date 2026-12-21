import type { WorkloadLine } from "../types";
import { buildReport, type Report } from "./optimize";

/** Growth steps offered on the report. 1 is today. */
export const GROWTH_FACTORS = [1, 2, 3, 5, 10] as const;
export type GrowthFactor = (typeof GROWTH_FACTORS)[number];

/**
 * The report for the same workloads at `factor` times today's request volume. Prompt sizes,
 * models and the caching and batch shares stay as entered, and prices stay at today's list
 * prices: it answers "what if we had more of the same traffic", not "what if we changed".
 */
export function forecastReport(lines: WorkloadLine[], factor: number): Report {
  if (!Number.isFinite(factor) || factor <= 0) throw new RangeError("factor must be positive");
  return buildReport(lines.map((l) => ({ ...l, requestsPerMonth: l.requestsPerMonth * factor })));
}
