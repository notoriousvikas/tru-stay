import { BENCHMARK_PROPERTIES, BENCHMARK_SCENARIOS } from "./dataset";
import { computeCommuteMatrix } from "@/lib/maps/google-maps";
import { calculateTrueMonthlyCost } from "@/lib/cost/engine";
import { attachRankings, computeValueScore } from "@/lib/ranking/score";
import { hasLiveMapsServerKey, isDemoMode } from "@/lib/env";
import type { RankedPropertyResult } from "@/lib/types";

export interface BenchmarkCaseResult {
  scenarioId: string;
  scenarioTitle: string;
  expectedConstraints: string;
  observedSummary: string;
  passedConstraints: boolean;
  costFormulaMatches: boolean;
  rentOnlyTopId: string;
  rentOnlyTopTitle: string;
  trueCostTopId: string;
  trueCostTopTitle: string;
  rankChanged: boolean;
  eligibleCount: number;
  latencyMs: number;
  humanRating?: number;
  comment?: string;
}

export interface BenchmarkRunReport {
  datasetName: string;
  propertyCount: number;
  scenarioCount: number;
  mode: "demo_estimate" | "google_maps_live";
  metrics: {
    costCalculationExactMatchRate: number;
    constraintSatisfactionRate: number;
    rankingDivergenceCount: number;
    avgSearchLatencyMs: number;
    avgHumanRating: number | null;
    routeEstimateDeltaSummary: string;
  };
  testCases: BenchmarkCaseResult[];
  conditions: string;
  notes?: string;
  createdAt: string;
}

export async function executeBenchmark(options?: {
  notes?: string;
  humanRatings?: Array<{ scenarioId: string; rating: number; comment?: string }>;
}): Promise<BenchmarkRunReport> {
  const modeUsed = hasLiveMapsServerKey() && !isDemoMode() ? "google_maps_live" : "demo_estimate";
  const ratingMap = new Map((options?.humanRatings ?? []).map((r) => [r.scenarioId, r]));
  const testCases: BenchmarkCaseResult[] = [];

  for (const scenario of BENCHMARK_SCENARIOS) {
    const start = Date.now();
    const commuteMap = await computeCommuteMatrix(
      BENCHMARK_PROPERTIES.map((p) => ({
        _id: p._id,
        lat: p.coordinates.lat,
        lng: p.coordinates.lng,
      })),
      {
        placeId: scenario.anchorPlaceId,
        label: scenario.anchorLabel,
        lat: scenario.anchorLat,
        lng: scenario.anchorLng,
      },
      scenario.mode,
      9
    );

    const scored: RankedPropertyResult[] = BENCHMARK_PROPERTIES.map((property) => {
      const commute = commuteMap.get(property._id)!;
      const cost = calculateTrueMonthlyCost({
        propertyId: property._id,
        rent: property.rent,
        maintenance: property.maintenance,
        parkingFee: property.parkingFee,
        deposit: property.deposit,
        distanceKm: commute.distanceKm,
        durationMinutes: commute.durationMinutes,
        mode: scenario.mode,
        fareFromApi: commute.fareFromApi,
        isRouteEstimated: commute.isEstimated,
        assumptions: { commutingDaysPerMonth: scenario.commutingDaysPerMonth },
        calculatedAt: commute.calculatedAt,
      });
      const score = computeValueScore(property, cost, {
        maxBudget: scenario.maxBudget,
        maxCommuteMinutes: scenario.maxCommuteMinutes,
        preferredBhk: scenario.preferredBhk,
      });
      return { property, commute, cost, score };
    });

    // Independent manual formula verification check across every item
    const costFormulaMatches = scored.every((r) => {
      const manualTransport = Math.round(r.cost.oneWayFare * 2 * r.cost.commutingDaysPerMonth + r.cost.monthlyTolls);
      const manualTotal = Math.round(r.property.rent + r.property.maintenance + r.cost.recurringParking + manualTransport);
      const manualHours = Number(((r.cost.oneWayDurationMinutes * 2 * r.cost.commutingDaysPerMonth) / 60).toFixed(1));
      return (
        r.cost.monthlyTransportCost === manualTransport &&
        r.cost.trueMonthlyCost === manualTotal &&
        r.cost.monthlyCommuteHours === manualHours
      );
    });

    const rankedAll = attachRankings(scored);
    const eligible = rankedAll.filter((r) => r.score.satisfiesConstraints);
    const passedConstraints = eligible.every(
      (r) =>
        r.cost.trueMonthlyCost <= scenario.maxBudget &&
        r.cost.oneWayDurationMinutes <= scenario.maxCommuteMinutes
    );

    const rentSorted = [...rankedAll].sort((a, b) => a.property.rent - b.property.rent);
    const trueCostSorted = [...rankedAll].sort((a, b) => a.cost.trueMonthlyCost - b.cost.trueMonthlyCost);

    const rentOnlyTop = rentSorted[0]!;
    const trueCostTop = trueCostSorted[0]!;
    const rankChanged = rentOnlyTop.property._id !== trueCostTop.property._id;
    const latencyMs = Math.max(1, Date.now() - start);
    const human = ratingMap.get(scenario.id);

    testCases.push({
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      expectedConstraints: scenario.expectedConstraintsSummary,
      observedSummary: `${eligible.length} eligible. Lowest rent: ${rentOnlyTop.property.title} (₹${rentOnlyTop.property.rent.toLocaleString("en-IN")}); Lowest true cost: ${trueCostTop.property.title} (₹${trueCostTop.cost.trueMonthlyCost.toLocaleString("en-IN")}).`,
      passedConstraints,
      costFormulaMatches,
      rentOnlyTopId: rentOnlyTop.property._id,
      rentOnlyTopTitle: rentOnlyTop.property.title,
      trueCostTopId: trueCostTop.property._id,
      trueCostTopTitle: trueCostTop.property.title,
      rankChanged,
      eligibleCount: eligible.length,
      latencyMs,
      humanRating: human?.rating,
      comment: human?.comment,
    });
  }

  const exactCostMatches = testCases.filter((t) => t.costFormulaMatches).length;
  const passedAll = testCases.filter((t) => t.passedConstraints).length;
  const divergenceCount = testCases.filter((t) => t.rankChanged).length;
  const avgLatency = Math.round(testCases.reduce((s, t) => s + t.latencyMs, 0) / Math.max(1, testCases.length));

  const rated = testCases.filter((t) => typeof t.humanRating === "number");
  const avgHumanRating =
    rated.length > 0
      ? Number((rated.reduce((s, t) => s + (t.humanRating ?? 0), 0) / rated.length).toFixed(2))
      : null;

  return {
    datasetName: "Curated Bengaluru Benchmark v1 (12 properties, 5 renter scenarios)",
    propertyCount: BENCHMARK_PROPERTIES.length,
    scenarioCount: BENCHMARK_SCENARIOS.length,
    mode: modeUsed,
    metrics: {
      costCalculationExactMatchRate: Math.round((exactCostMatches / Math.max(1, testCases.length)) * 100),
      constraintSatisfactionRate: Math.round((passedAll / Math.max(1, testCases.length)) * 100),
      rankingDivergenceCount: divergenceCount,
      avgSearchLatencyMs: avgLatency,
      avgHumanRating,
      routeEstimateDeltaSummary:
        modeUsed === "google_maps_live"
          ? "Evaluated using live Google Maps Routes API."
          : "Evaluated in clearly labelled DEMO MODE using simulated Bengaluru detour/speed estimates. Live Google Maps comparison requires GOOGLE_MAPS_SERVER_KEY.",
    },
    testCases,
    conditions: `Node ${process.version} • mode=${modeUsed} • departureHour=9:00 AM • heuristic weights=(40/30/15/15)`,
    notes: options?.notes,
    createdAt: new Date().toISOString(),
  };
}
