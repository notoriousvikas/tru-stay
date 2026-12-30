import { DEFAULT_RANKING_WEIGHTS, type FurnishingType, type RankingWeights } from "@/lib/constants";
import type { PropertyDTO, RankedPropertyResult, TrueCostBreakdown, ValueScoreResult } from "@/lib/types";

export interface RankingCriteria {
  maxBudget?: number;
  maxCommuteMinutes?: number;
  desiredAmenities?: string[];
  preferredBhk?: number[];
  preferredFurnishing?: FurnishingType[];
  preferredLocalities?: string[];
  weights?: Partial<RankingWeights>;
}

export interface ScorePopulationStats {
  minCost: number;
  maxCost: number;
  minCommute: number;
  maxCommute: number;
}

function clamp(n: number, min = 0, max = 100): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function normalizeWeights(partial?: Partial<RankingWeights>): RankingWeights {
  const merged = { ...DEFAULT_RANKING_WEIGHTS, ...partial };
  const sum = merged.trueCost + merged.commute + merged.amenities + merged.preferences;
  if (sum <= 0) return DEFAULT_RANKING_WEIGHTS;
  return {
    trueCost: merged.trueCost / sum,
    commute: merged.commute / sum,
    amenities: merged.amenities / sum,
    preferences: merged.preferences / sum,
  };
}

/**
 * Explainable 0–100 Best Value Score (heuristic recommendation score).
 *
 * Rules:
 * - True Monthly Cost (40% default): lower relative to maxBudget (or pool range) scores higher.
 * - Commute duration (30% default): lower relative to maxCommute (or pool range) scores higher.
 * - Amenities match (15% default): ratio of desired amenities present; if none specified, scales by amenity richness (0–8 amenities).
 * - Preference match (15% default): BHK match (50%), furnishing match (35%), locality match (15%).
 * - Hard constraints are explicitly checked and recorded before labeling a property as a match.
 */
export function computeValueScore(
  property: PropertyDTO,
  cost: TrueCostBreakdown,
  criteria: RankingCriteria,
  stats?: ScorePopulationStats
): ValueScoreResult {
  const weights = normalizeWeights(criteria.weights);
  const violations: string[] = [];

  if (criteria.maxBudget !== undefined && cost.trueMonthlyCost > criteria.maxBudget) {
    violations.push(
      `True Monthly Cost (₹${cost.trueMonthlyCost.toLocaleString("en-IN")}) exceeds ₹${criteria.maxBudget.toLocaleString("en-IN")} budget`
    );
  }
  if (criteria.maxCommuteMinutes !== undefined && cost.oneWayDurationMinutes > criteria.maxCommuteMinutes) {
    violations.push(
      `One-way commute (${cost.oneWayDurationMinutes} min) exceeds ${criteria.maxCommuteMinutes} min limit`
    );
  }

  // 1. True Cost Score (0-100)
  let trueCostScore: number;
  if (criteria.maxBudget !== undefined) {
    const floor = Math.min(criteria.maxBudget * 0.45, stats?.minCost ?? criteria.maxBudget * 0.45);
    const range = Math.max(1000, criteria.maxBudget - floor);
    if (cost.trueMonthlyCost <= criteria.maxBudget) {
      trueCostScore = 60 + 40 * (1 - (cost.trueMonthlyCost - floor) / range);
    } else {
      const overRatio = (cost.trueMonthlyCost - criteria.maxBudget) / criteria.maxBudget;
      trueCostScore = Math.max(0, 50 - overRatio * 100);
    }
  } else if (stats && stats.maxCost > stats.minCost) {
    trueCostScore = 100 * (1 - (cost.trueMonthlyCost - stats.minCost) / (stats.maxCost - stats.minCost));
    trueCostScore = 25 + 0.75 * trueCostScore;
  } else {
    trueCostScore = 78;
  }
  trueCostScore = Math.round(clamp(trueCostScore));

  // 2. Commute Score (0-100)
  let commuteScore: number;
  const maxRefCommute = criteria.maxCommuteMinutes ?? Math.max(60, stats?.maxCommute ?? 60);
  if (criteria.maxCommuteMinutes !== undefined) {
    if (cost.oneWayDurationMinutes <= criteria.maxCommuteMinutes) {
      commuteScore = 50 + 50 * (1 - cost.oneWayDurationMinutes / Math.max(1, criteria.maxCommuteMinutes));
    } else {
      const overRatio = (cost.oneWayDurationMinutes - criteria.maxCommuteMinutes) / Math.max(1, criteria.maxCommuteMinutes);
      commuteScore = Math.max(0, 40 - overRatio * 80);
    }
  } else {
    commuteScore = 100 - (cost.oneWayDurationMinutes / Math.max(1, maxRefCommute)) * 75;
  }
  commuteScore = Math.round(clamp(commuteScore));

  // 3. Amenities Score (0-100)
  const propAmenities = new Set(property.amenities.map((a) => a.toLowerCase()));
  let amenitiesScore: number;
  if (criteria.desiredAmenities && criteria.desiredAmenities.length > 0) {
    const matched = criteria.desiredAmenities.filter((a) => propAmenities.has(a.toLowerCase())).length;
    amenitiesScore = (matched / criteria.desiredAmenities.length) * 100;
  } else {
    amenitiesScore = Math.min(100, 35 + property.amenities.length * 8.5);
  }
  amenitiesScore = Math.round(clamp(amenitiesScore));

  // 4. Preferences Score (0-100)
  let prefPoints = 0;
  let prefMax = 0;

  if (criteria.preferredBhk && criteria.preferredBhk.length > 0) {
    prefMax += 50;
    if (criteria.preferredBhk.includes(property.bhk)) prefPoints += 50;
    else if (criteria.preferredBhk.some((b) => Math.abs(b - property.bhk) === 1)) prefPoints += 20;
  } else {
    prefMax += 50;
    prefPoints += 40;
  }

  if (criteria.preferredFurnishing && criteria.preferredFurnishing.length > 0) {
    prefMax += 35;
    if (criteria.preferredFurnishing.includes(property.furnishing)) prefPoints += 35;
    else if (property.furnishing === "semi-furnished") prefPoints += 18;
  } else {
    prefMax += 35;
    prefPoints += property.furnishing === "fully-furnished" ? 32 : property.furnishing === "semi-furnished" ? 28 : 20;
  }

  if (criteria.preferredLocalities && criteria.preferredLocalities.length > 0) {
    prefMax += 15;
    if (criteria.preferredLocalities.some((loc) => loc.toLowerCase() === property.locality.toLowerCase())) {
      prefPoints += 15;
    }
  } else {
    prefMax += 15;
    prefPoints += 12;
  }

  const preferencesScore = Math.round(clamp((prefPoints / Math.max(1, prefMax)) * 100));

  const wCost = trueCostScore * weights.trueCost;
  const wCommute = commuteScore * weights.commute;
  const wAmenities = amenitiesScore * weights.amenities;
  const wPrefs = preferencesScore * weights.preferences;

  let totalScore = Math.round(clamp(wCost + wCommute + wAmenities + wPrefs));
  const satisfiesConstraints = violations.length === 0;
  if (!satisfiesConstraints) {
    // Cap score visibly when hard constraints fail so over-budget homes never masquerade as top matches
    totalScore = Math.min(totalScore, 49);
  }

  let label: ValueScoreResult["label"];
  if (!satisfiesConstraints) label = "Over Constraint";
  else if (totalScore >= 85) label = "Excellent Value";
  else if (totalScore >= 72) label = "Strong Match";
  else if (totalScore >= 58) label = "Good Option";
  else label = "Fair Trade-off";

  const explanationParts: string[] = [];
  if (!satisfiesConstraints) {
    explanationParts.push(`Outside constraint: ${violations.join("; ")}.`);
  } else {
    if (trueCostScore >= 80) explanationParts.push("strong monthly cost value");
    else if (trueCostScore >= 65) explanationParts.push("balanced monthly cost");
    if (commuteScore >= 80) explanationParts.push(`short ${cost.oneWayDurationMinutes} min commute`);
    else if (commuteScore < 55) explanationParts.push(`longer ${cost.oneWayDurationMinutes} min commute`);
    if (amenitiesScore >= 80) explanationParts.push("high amenity fit");
  }

  const explanation =
    explanationParts.length > 0
      ? !satisfiesConstraints
        ? explanationParts.join(" ")
        : `Heuristic ${totalScore}/100: ${explanationParts.join(", ")}.`
      : `Heuristic ${totalScore}/100 based on cost (${trueCostScore}), commute (${commuteScore}), amenities (${amenitiesScore}), and preferences (${preferencesScore}).`;

  return {
    totalScore,
    isHeuristic: true,
    label,
    satisfiesConstraints,
    constraintViolations: violations,
    components: {
      trueCost: { score: trueCostScore, weight: weights.trueCost, weighted: Number(wCost.toFixed(1)) },
      commute: { score: commuteScore, weight: weights.commute, weighted: Number(wCommute.toFixed(1)) },
      amenities: { score: amenitiesScore, weight: weights.amenities, weighted: Number(wAmenities.toFixed(1)) },
      preferences: { score: preferencesScore, weight: weights.preferences, weighted: Number(wPrefs.toFixed(1)) },
    },
    explanation,
  };
}

export function attachRankings(items: RankedPropertyResult[]): RankedPropertyResult[] {
  const byRent = [...items].sort((a, b) => a.cost.rent - b.cost.rent);
  const byTrueCost = [...items].sort((a, b) => a.cost.trueMonthlyCost - b.cost.trueMonthlyCost);
  const byBestValue = [...items].sort((a, b) => {
    if (a.score.satisfiesConstraints !== b.score.satisfiesConstraints) {
      return a.score.satisfiesConstraints ? -1 : 1;
    }
    if (b.score.totalScore !== a.score.totalScore) return b.score.totalScore - a.score.totalScore;
    return a.cost.trueMonthlyCost - b.cost.trueMonthlyCost;
  });

  const rentMap = new Map(byRent.map((r, idx) => [r.property._id, idx + 1]));
  const costMap = new Map(byTrueCost.map((r, idx) => [r.property._id, idx + 1]));
  const valueMap = new Map(byBestValue.map((r, idx) => [r.property._id, idx + 1]));

  return items.map((item) => ({
    ...item,
    rentOnlyRank: rentMap.get(item.property._id),
    trueCostRank: costMap.get(item.property._id),
    bestValueRank: valueMap.get(item.property._id),
  }));
}
