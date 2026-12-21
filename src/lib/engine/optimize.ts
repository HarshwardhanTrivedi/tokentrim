import { formatPercent } from "../labels";
import { getModel, MODELS } from "../pricing/catalog";
import { qualityTier, tierMeeting } from "../pricing/tiers";
import type { LeverId, ModelPricing, QualityTier, WorkloadLine } from "../types";
import {
  COMMITTED_DISCOUNT,
  EFFICIENT_THRESHOLD_USD,
  HIGH_SAVINGS_THRESHOLD_USD,
  ROUTABLE_SHARE,
  TOP_OPTIONS,
} from "./assumptions";
import { type CostOptions, monthlyCost, type TrafficSlice } from "./cost";

/**
 * Levers are applied in this fixed order. Each lever's saving is measured against the cost left
 * by the levers before it, so the savings add up exactly to (current - optimised) and nothing is
 * counted twice. Caching savings are only ever measured on the model we recommend keeping.
 */
export const LEVER_ORDER: readonly LeverId[] = [
  "downgrade",
  "routing",
  "caching",
  "batch",
  "committed",
];

export interface ModelOption {
  modelId: string;
  displayName: string;
  tier: QualityTier;
  /** Monthly cost with caching and batch applied where the model supports them. */
  monthlyCost: number;
}

interface LeverStep {
  lever: LeverId;
  costBefore: number;
  costAfter: number;
  saving: number;
  applied: boolean;
  detail: string;
}

export interface LineResult {
  lineId: string;
  label: string;
  currentModelId: string;
  recommendedModelId: string;
  routing: { targetModelId: string; share: number } | null;
  currentMonthly: number;
  optimisedMonthly: number;
  savingMonthly: number;
  steps: LeverStep[];
  topOptions: ModelOption[];
  reason: string;
}

export interface Report {
  lines: LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  savingMonthly: number;
  savingAnnual: number;
  savingByLever: Record<LeverId, number>;
  verdict: "high-savings" | "worth-it" | "already-efficient";
}

function slice(line: WorkloadLine, share = 1): TrafficSlice {
  return {
    requestsPerMonth: line.requestsPerMonth * share,
    avgInputTokens: line.avgInputTokens,
    avgOutputTokens: line.avgOutputTokens,
  };
}

function leverOptions(line: WorkloadLine, caching: boolean, batch: boolean): CostOptions {
  return {
    cacheablePrefixShare: caching ? line.cacheablePrefixShare : 0,
    batchableShare: batch ? line.batchableShare : 0,
  };
}

/**
 * Models that meet the line's quality requirement, cheapest fully-optimised first. At the same
 * price, today's provider wins: switching has a cost (contract, SDK, testing) we don't price.
 */
function rankCandidates(line: WorkloadLine): ModelOption[] {
  const options: ModelOption[] = [];
  for (const model of MODELS) {
    const tier = tierMeeting(model.id, line.taskType, line.quality);
    if (tier === null) continue;
    options.push({
      modelId: model.id,
      displayName: model.displayName,
      tier,
      monthlyCost: monthlyCost(model, slice(line), leverOptions(line, true, true)),
    });
  }
  const home = getModel(line.modelId).provider;
  const isAway = (o: ModelOption) => Number(getModel(o.modelId).provider !== home);
  // Rounded so float noise can't break a genuine tie.
  const price = (o: ModelOption) => Math.round(o.monthlyCost * 1e6);
  return options.sort((a, b) => price(a) - price(b) || isAway(a) - isAway(b) || a.tier - b.tier);
}

/** Cheapest model that is at least "good enough" for the task: where routed traffic goes. */
function routingTarget(line: WorkloadLine, exclude: string): ModelPricing | null {
  let best: ModelPricing | null = null;
  let bestCost = Infinity;
  for (const model of MODELS) {
    if (model.id === exclude) continue;
    if (tierMeeting(model.id, line.taskType, "good-enough") === null) continue;
    const cost = monthlyCost(model, slice(line));
    if (cost < bestCost) {
      best = model;
      bestCost = cost;
    }
  }
  return best;
}

function step(lever: LeverId, before: number, after: number, detail: string): LeverStep {
  // A lever that would raise the bill is not applied.
  const applied = after < before - 1e-9;
  return {
    lever,
    costBefore: before,
    costAfter: applied ? after : before,
    saving: applied ? before - after : 0,
    applied,
    detail,
  };
}

export function optimiseLine(line: WorkloadLine): LineResult {
  const current = getModel(line.modelId);
  const currentMonthly = monthlyCost(current, slice(line));
  const ranked = rankCandidates(line);

  // 1. Downgrade: keep the current model unless a qualifying model ends up cheaper.
  const currentFinal = monthlyCost(current, slice(line), leverOptions(line, true, true));
  const best = ranked[0];
  const recommended =
    best && best.modelId !== current.id && best.monthlyCost < currentFinal - 1e-9
      ? getModel(best.modelId)
      : current;
  const afterDowngrade = monthlyCost(recommended, slice(line));
  const steps: LeverStep[] = [
    step(
      "downgrade",
      currentMonthly,
      afterDowngrade,
      recommended.id === current.id
        ? `${current.displayName} is already the cheapest model that meets your quality bar.`
        : `Move from ${current.displayName} to ${recommended.displayName}.`,
    ),
  ];
  let cost = steps[0].costAfter;
  const model = steps[0].applied ? recommended : current;

  // 2. Routing: only when the user insists on frontier quality, send the easy share elsewhere.
  let routing: LineResult["routing"] = null;
  const target = line.quality === "frontier" ? routingTarget(line, model.id) : null;
  if (target) {
    const share = ROUTABLE_SHARE[line.taskType];
    const routed = monthlyCost(model, slice(line, 1 - share)) + monthlyCost(target, slice(line, share));
    const s = step(
      "routing",
      cost,
      routed,
      `Send the easiest ${formatPercent(share)} of requests to ${target.displayName}.`,
    );
    steps.push(s);
    if (s.applied) {
      routing = { targetModelId: target.id, share };
      cost = s.costAfter;
    }
  } else {
    steps.push(step("routing", cost, cost, "Not needed: the whole line can move to a cheaper model."));
  }

  // Cost of the post-routing traffic mix under a given set of levers.
  const mix = (caching: boolean, batch: boolean): number => {
    const opts = leverOptions(line, caching, batch);
    if (!routing) return monthlyCost(model, slice(line), opts);
    const t = getModel(routing.targetModelId);
    return (
      monthlyCost(model, slice(line, 1 - routing.share), opts) +
      monthlyCost(t, slice(line, routing.share), opts)
    );
  };

  // 3. Caching, on the models we are actually keeping.
  const cachingStep = step(
    "caching",
    cost,
    mix(true, false),
    `Cache the repeated ${formatPercent(line.cacheablePrefixShare)} of each prompt.`,
  );
  steps.push(cachingStep);
  cost = cachingStep.costAfter;

  // 4. Batch, on top of whatever caching left.
  const batchStep = step(
    "batch",
    cost,
    mix(cachingStep.applied, true),
    `Send the ${formatPercent(line.batchableShare)} of requests that can wait through the batch API.`,
  );
  steps.push(batchStep);
  cost = batchStep.costAfter;

  // 5. Committed capacity: Meterline's flat discount on what is left.
  const committedStep = step(
    "committed",
    cost,
    cost * (1 - COMMITTED_DISCOUNT),
    `Meterline committed capacity: assumed flat ${formatPercent(COMMITTED_DISCOUNT)} off list price.`,
  );
  steps.push(committedStep);
  cost = committedStep.costAfter;

  const result = {
    lineId: line.id,
    label: line.label,
    currentModelId: current.id,
    recommendedModelId: model.id,
    routing,
    currentMonthly,
    optimisedMonthly: cost,
    savingMonthly: currentMonthly - cost,
    steps,
    topOptions: ranked.slice(0, TOP_OPTIONS),
  };
  return { ...result, reason: explain(result, line) };
}

/** Levers that save money on their own, before Meterline's discount. */
export const isOrganicLever = (lever: LeverId) => lever !== "committed";

/** One plain sentence on the biggest change, built from the numbers rather than from an LLM. */
function explain(r: Omit<LineResult, "reason">, line: WorkloadLine): string {
  const biggest = r.steps
    .filter((s) => isOrganicLever(s.lever) && s.applied)
    .sort((a, b) => b.saving - a.saving)[0];
  if (!biggest) {
    return "This line is already efficient; only Meterline's committed-capacity discount applies.";
  }
  const tier = qualityTier(r.recommendedModelId, line.taskType);
  switch (biggest.lever) {
    case "downgrade":
      return `${getModel(r.recommendedModelId).displayName} is rated tier ${tier} for ${line.taskType} work and costs far less per token.`;
    case "routing":
      return `You keep ${getModel(r.recommendedModelId).displayName} for hard requests and send the easy ones to a cheaper model.`;
    case "caching":
      return "Most of each prompt repeats, and cached input is billed at a fraction of the normal rate.";
    case "batch":
      return "A large share of this traffic can wait, and the batch API halves its price.";
    default:
      return biggest.detail;
  }
}

export function buildReport(lines: WorkloadLine[]): Report {
  const results = lines.map(optimiseLine);
  const savingByLever = Object.fromEntries(LEVER_ORDER.map((l) => [l, 0])) as Record<LeverId, number>;
  for (const r of results) {
    for (const s of r.steps) savingByLever[s.lever] += s.saving;
  }
  const currentMonthly = results.reduce((sum, r) => sum + r.currentMonthly, 0);
  const optimisedMonthly = results.reduce((sum, r) => sum + r.optimisedMonthly, 0);
  const savingMonthly = currentMonthly - optimisedMonthly;
  // The verdict ignores the Meterline discount: we only call a setup inefficient on its own merits.
  const organicSaving = savingMonthly - savingByLever.committed;

  return {
    lines: results,
    currentMonthly,
    optimisedMonthly,
    savingMonthly,
    savingAnnual: savingMonthly * 12,
    savingByLever,
    verdict:
      organicSaving < EFFICIENT_THRESHOLD_USD
        ? "already-efficient"
        : savingMonthly > HIGH_SAVINGS_THRESHOLD_USD
          ? "high-savings"
          : "worth-it",
  };
}
