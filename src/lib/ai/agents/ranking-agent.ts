import { TOOL_REGISTRY } from "@/lib/ai/tools/registry";
import type { FurnishingType } from "@/lib/constants";
import type { CommuteEstimate, PropertyDTO, RankedPropertyResult, TrueCostBreakdown } from "@/lib/types";

export interface RankingAgentCriteria {
  maxBudget?: number;
  maxCommuteMinutes?: number;
  desiredAmenities?: string[];
  preferredBhk?: number[];
  preferredFurnishing?: FurnishingType[];
  preferredLocalities?: string[];
  includeOverBudget?: boolean;
}

/**
 * Ranking Agent: Scores and sorts eligible homes using the deterministic
 * 0–100 Best Value heuristic.
 */
export function runRankingAgent(
  candidates: Array<{ property: PropertyDTO; commute: CommuteEstimate; cost: TrueCostBreakdown }>,
  criteria: RankingAgentCriteria
): {
  ranked: RankedPropertyResult[];
  eligibleCount: number;
  filteredOutCount: number;
} {
  const all = TOOL_REGISTRY.rankProperties.execute(
    { ...criteria, includeOverBudget: true },
    candidates
  );
  const eligible = all.filter((r) => r.score.satisfiesConstraints);
  const ranked = criteria.includeOverBudget ? all : eligible;
  return {
    ranked,
    eligibleCount: eligible.length,
    filteredOutCount: all.length - eligible.length,
  };
}
