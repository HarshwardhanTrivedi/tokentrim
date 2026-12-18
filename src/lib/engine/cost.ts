import type { ModelPricing, PriceBand } from "../types";
import { CACHE_WRITE_SHARE, MIN_CACHEABLE_PREFIX_TOKENS } from "./assumptions";

export interface TrafficSlice {
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
}

export interface CostOptions {
  /** 0..1 share of input tokens served from a prompt cache. 0 = caching off. */
  cacheablePrefixShare: number;
  /** 0..1 share of requests sent through the batch API. 0 = batch off. */
  batchableShare: number;
}

export const NO_LEVERS: CostOptions = { cacheablePrefixShare: 0, batchableShare: 0 };

const PER_MILLION = 1_000_000;

export function priceBandFor(model: ModelPricing, avgInputTokens: number): PriceBand {
  const lc = model.longContext;
  return lc && avgInputTokens > lc.thresholdTokens ? lc : model.standard;
}

/** Can this model cache this prefix at all? */
export function cachingApplies(
  model: ModelPricing,
  avgInputTokens: number,
  cacheablePrefixShare: number,
): boolean {
  const band = priceBandFor(model, avgInputTokens);
  const prefixTokens = avgInputTokens * cacheablePrefixShare;
  return band.cacheReadPerM !== null && prefixTokens >= MIN_CACHEABLE_PREFIX_TOKENS;
}

/** Cost of one request's tokens at list prices, with an optional cached share of input. */
function costPerRequest(band: PriceBand, slice: TrafficSlice, cachedShare: number): number {
  const cachedTokens = slice.avgInputTokens * cachedShare;
  const freshTokens = slice.avgInputTokens - cachedTokens;
  const readPrice = band.cacheReadPerM ?? band.inputPerM;
  const writePrice = band.cacheWritePerM ?? band.inputPerM;
  const cachedPrice = CACHE_WRITE_SHARE * writePrice + (1 - CACHE_WRITE_SHARE) * readPrice;

  return (
    (freshTokens * band.inputPerM +
      cachedTokens * cachedPrice +
      slice.avgOutputTokens * band.outputPerM) /
    PER_MILLION
  );
}

/** Monthly USD cost of a slice of traffic on a model. Pure and deterministic. */
export function monthlyCost(
  model: ModelPricing,
  slice: TrafficSlice,
  options: CostOptions = NO_LEVERS,
): number {
  if (slice.requestsPerMonth <= 0) return 0;
  const band = priceBandFor(model, slice.avgInputTokens);
  const cachedShare = cachingApplies(model, slice.avgInputTokens, options.cacheablePrefixShare)
    ? options.cacheablePrefixShare
    : 0;

  const perRequest = costPerRequest(band, slice, cachedShare);
  const batchShare = model.batchMultiplier === null ? 0 : options.batchableShare;
  const batchMultiplier = model.batchMultiplier ?? 1;
  // Where the provider doesn't stack the discounts, batched requests pay the uncached batch rate.
  const batchPerRequest =
    model.cacheStacksWithBatch === false ? costPerRequest(band, slice, 0) : perRequest;

  const syncCost = perRequest * slice.requestsPerMonth * (1 - batchShare);
  const batchCost = batchPerRequest * batchMultiplier * slice.requestsPerMonth * batchShare;
  return syncCost + batchCost;
}
