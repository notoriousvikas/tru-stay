import { BENGALURU_ANCHORS, TRANSPORT_MODE_LABELS, type TransportMode } from "@/lib/constants";
import { findAnchorByPlaceId, TOOL_REGISTRY } from "@/lib/ai/tools/registry";
import { runSearchIntentAgent } from "@/lib/ai/agents/search-agent";
import { runCommuteAgent } from "@/lib/ai/agents/commute-agent";
import { runCostAgent } from "@/lib/ai/agents/cost-agent";
import { runRankingAgent } from "@/lib/ai/agents/ranking-agent";
import { runRecommendationAgent } from "@/lib/ai/agents/recommendation-agent";
import type { RankedPropertyResult } from "@/lib/types";
import type { RouteAnchor } from "@/lib/maps/google-maps";
import { formatINR } from "@/lib/utils";
import { getPropertiesByIds } from "@/lib/db/property-service";

export interface TimelineStep {
  step: string;
  status: "done" | "skipped" | "error";
  detail?: string;
}

export interface OrchestratorInput {
  message: string;
  userId?: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  contextPropertyIds?: string[];
  anchorPlaceId?: string;
  mode?: TransportMode;
  commutingDaysPerMonth?: number;
}

export interface ModeComparisonRow {
  mode: TransportMode;
  label: string;
  monthlyTransportCost: number;
  trueMonthlyCost: number;
  oneWayMinutes: number;
  monthlyCommuteHours: number;
}

export interface OrchestratorResponse {
  headline: string;
  explanation: string;
  highlights: Array<{ propertyId: string; reason: string }>;
  tradeOffs: string[];
  followUpSuggestion?: string;
  followUpChips: string[];
  results: RankedPropertyResult[];
  timeline: TimelineStep[];
  appliedFilters: {
    anchor: RouteAnchor;
    mode: TransportMode;
    maxBudget?: number;
    maxCommuteMinutes?: number;
    bhk?: number[];
    commutingDaysPerMonth: number;
  };
  scenarioComparison?: {
    fromMode: TransportMode;
    toMode: TransportMode;
    avgMonthlySavings: number;
    avgCommuteDeltaMinutes: number;
  };
  topPickInsights?: {
    propertyTitle: string;
    moveInCashNeeded: number;
    deposit: number;
    firstMonthTotal: number;
    modeBreakdown: ModeComparisonRow[];
    rentTrapWarning?: string;
  };
  pendingConfirmation?: {
    type: "save_search";
    label: string;
    payload: Record<string, unknown>;
  };
  aiEngine: "grok_live" | "deterministic_fallback";
  toolCallsUsed: number;
}

const MAX_TOOL_CALLS = 8;

/**
 * Bounded Agentic Orchestrator for TrueStay AI.
 * Coordinates Search -> Commute -> Cost -> Ranking -> Recommendation agents
 * through a limited, typed tool registry with zero hidden mutations.
 */
export async function orchestrateTrueStayAI(input: OrchestratorInput): Promise<OrchestratorResponse> {
  const timeline: TimelineStep[] = [];
  let toolCallsUsed = 0;

  const trackTool = () => {
    toolCallsUsed += 1;
    if (toolCallsUsed > MAX_TOOL_CALLS) {
      throw new Error("Agent tool call limit reached.");
    }
  };

  // Step 1: Understand requirements (Search Agent)
  const { intent, usedGrok: intentUsedGrok } = await runSearchIntentAgent(
    input.history && input.history.length > 0
      ? `Context from previous messages:\n${input.history.slice(-3).map((h) => `${h.role}: ${h.content.slice(0, 160)}`).join("\n")}\n\nLatest request: ${input.message}`
      : input.message,
    Boolean(input.contextPropertyIds && input.contextPropertyIds.length > 0)
  );

  // Read saved preferences (read-only tool) if user is authenticated
  let savedPrefs: Awaited<ReturnType<typeof TOOL_REGISTRY.getSavedPreferences.execute>> = {};
  if (input.userId) {
    trackTool();
    savedPrefs = await TOOL_REGISTRY.getSavedPreferences.execute({ userId: input.userId });
  }

  // Resolve anchor: query > explicit dropdown > saved pref > default ITPL
  let anchor: RouteAnchor | null = null;
  if (intent.anchorQuery) {
    trackTool();
    anchor = await TOOL_REGISTRY.resolveAnchor.execute({ query: intent.anchorQuery });
  }
  if (!anchor && input.anchorPlaceId) {
    anchor = findAnchorByPlaceId(input.anchorPlaceId);
  }
  if (!anchor && savedPrefs.anchor) {
    anchor = savedPrefs.anchor;
  }
  if (!anchor) {
    anchor = {
      placeId: BENGALURU_ANCHORS[0]!.placeId,
      label: BENGALURU_ANCHORS[0]!.label,
      lat: BENGALURU_ANCHORS[0]!.lat,
      lng: BENGALURU_ANCHORS[0]!.lng,
    };
  }

  const mode: TransportMode = intent.mode ?? input.mode ?? savedPrefs.transportMode ?? "metro";
  const commutingDays = intent.commutingDaysPerMonth ?? input.commutingDaysPerMonth ?? savedPrefs.commutingDaysPerMonth ?? 22;
  const maxBudget = intent.maxBudget ?? savedPrefs.maxTrueMonthlyBudget ?? undefined;
  const maxCommuteMinutes = intent.maxCommuteMinutes ?? savedPrefs.maxCommuteMinutes ?? undefined;

  timeline.push({
    step: "Understanding your requirements",
    status: "done",
    detail: `${intent.intent} • Anchor: ${anchor.label.split(",")[0]} • Mode: ${TRANSPORT_MODE_LABELS[mode]}${maxBudget ? ` • Max ${formatINR(maxBudget)}` : ""}${intentUsedGrok ? " (Grok)" : " (Parser fallback)"}`,
  });

  // Step 2: Search approved properties (read-only DB tool)
  trackTool();
  let properties = (
    await TOOL_REGISTRY.searchProperties.execute({
      bhk: intent.bhk,
      furnishing: intent.furnishing,
      amenities: intent.amenities,
      // When user explicitly mentions a locality without anchor conflict, prefer it only if intent is locality-narrowed
      locality: intent.intent === "search" && intent.locality && !intent.anchorQuery ? intent.locality : undefined,
    })
  ).properties;

  if (intent.intent === "compare" && input.contextPropertyIds && input.contextPropertyIds.length >= 2) {
    const selected = await getPropertiesByIds(input.contextPropertyIds);
    if (selected.length >= 2) {
      properties = selected;
    }
  } else if (properties.length === 0) {
    // Broaden search safely if strict amenity/furnishing filter returned 0
    trackTool();
    properties = (await TOOL_REGISTRY.searchProperties.execute({})).properties;
  }

  timeline.push({
    step: "Searching approved properties",
    status: "done",
    detail: `Found ${properties.length} verified approved listing(s) in catalog.`,
  });

  // Step 3: Calculate commute matrix (Commute Agent)
  trackTool();
  const commuteResult = await runCommuteAgent(properties, anchor, mode, 9);
  timeline.push({
    step: "Calculating commute",
    status: "done",
    detail: `${TRANSPORT_MODE_LABELS[mode]} matrix: ${commuteResult.sourceSummary}.`,
  });

  // Step 4: Deterministic True Monthly Cost engine (Cost Agent)
  trackTool();
  const costed = await runCostAgent(properties, commuteResult.commutes, mode, {
    commutingDaysPerMonth: commutingDays,
  });

  // Optional mode-switch scenario ("metro instead of bike")
  let scenarioComparison: OrchestratorResponse["scenarioComparison"];
  let scenarioNote: string | undefined;
  if (intent.compareMode && intent.compareMode !== mode) {
    trackTool();
    const altCommute = await runCommuteAgent(properties.slice(0, 12), anchor, intent.compareMode, 9);
    const altCosted = await runCostAgent(properties.slice(0, 12), altCommute.commutes, intent.compareMode, {
      commutingDaysPerMonth: commutingDays,
    });
    const deltas = altCosted
      .map((alt) => {
        const base = costed.find((c) => c.property._id === alt.property._id);
        if (!base) return null;
        return {
          costSave: alt.cost.trueMonthlyCost - base.cost.trueMonthlyCost,
          minDelta: base.cost.oneWayDurationMinutes - alt.cost.oneWayDurationMinutes,
        };
      })
      .filter((x): x is { costSave: number; minDelta: number } => Boolean(x));

    if (deltas.length > 0) {
      const avgSavings = Math.round(deltas.reduce((s, d) => s + d.costSave, 0) / deltas.length);
      const avgMinDelta = Math.round(deltas.reduce((s, d) => s + d.minDelta, 0) / deltas.length);
      scenarioComparison = {
        fromMode: intent.compareMode,
        toMode: mode,
        avgMonthlySavings: avgSavings,
        avgCommuteDeltaMinutes: avgMinDelta,
      };
      scenarioNote = `Switching from ${TRANSPORT_MODE_LABELS[intent.compareMode]} to ${TRANSPORT_MODE_LABELS[mode]} ${
        avgSavings >= 0 ? `saves ~${formatINR(avgSavings)}/month` : `adds ~${formatINR(Math.abs(avgSavings))}/month`
      } on average, with ~${Math.abs(avgMinDelta)} min ${avgMinDelta >= 0 ? "longer" : "shorter"} one-way travel across the top options.`;
    }
  }

  // Ranking Agent
  const rankingResult = runRankingAgent(costed, {
    maxBudget,
    maxCommuteMinutes,
    desiredAmenities: intent.amenities,
    preferredBhk: intent.bhk ?? savedPrefs.preferredBhk,
    preferredFurnishing: intent.furnishing,
    preferredLocalities: intent.locality ? [intent.locality] : undefined,
    includeOverBudget: intent.wantsAlternatives || (costed.length > 0 && intent.intent === "alternatives"),
  });

  const topResults = rankingResult.ranked.slice(0, 6);
  timeline.push({
    step: "Comparing monthly costs",
    status: "done",
    detail: `${rankingResult.eligibleCount} matched hard constraints (${rankingResult.filteredOutCount} excluded).`,
  });

  // Step 5: Prepare grounded explanation (Recommendation Agent)
  const rec = await runRecommendationAgent(
    input.message,
    topResults,
    mode,
    anchor.label,
    scenarioNote
  );
  timeline.push({
    step: "Preparing recommendations",
    status: "done",
    detail: rec.usedGrok
      ? "Grounded explanation generated by Grok from verified database results."
      : "Deterministic explanation prepared (Grok API unavailable or fallback active).",
  });

  // Compute rich Decision Insights for the #1 pick (Move-In Cash + Multi-Mode Breakdown + Rent Trap Detector)
  let topPickInsights: OrchestratorResponse["topPickInsights"];
  const topPick = topResults[0];
  if (topPick) {
    const compareModes: TransportMode[] = ["metro", "bus", "bike", "cab"];
    const modeBreakdown: ModeComparisonRow[] = await Promise.all(
      compareModes.map(async (m) => {
        const cm = await TOOL_REGISTRY.getCommuteMatrix.execute({
          properties: [{ _id: topPick.property._id, lat: topPick.property.coordinates.lat, lng: topPick.property.coordinates.lng }],
          anchor,
          mode: m,
          departureHour: 9,
        });
        const est = cm.get(topPick.property._id)!;
        const c = await TOOL_REGISTRY.calculateTrueCost.execute({
          propertyId: topPick.property._id,
          rent: topPick.property.rent,
          maintenance: topPick.property.maintenance,
          parkingFee: topPick.property.parkingFee,
          deposit: topPick.property.deposit,
          distanceKm: est.distanceKm,
          durationMinutes: est.durationMinutes,
          mode: m,
          fareFromApi: est.fareFromApi ?? null,
          isRouteEstimated: est.isEstimated,
          assumptions: { commutingDaysPerMonth: commutingDays },
        });
        return {
          mode: m,
          label: TRANSPORT_MODE_LABELS[m].split(" ")[0]!,
          monthlyTransportCost: c.monthlyTransportCost,
          trueMonthlyCost: c.trueMonthlyCost,
          oneWayMinutes: c.oneWayDurationMinutes,
          monthlyCommuteHours: c.monthlyCommuteHours,
        };
      })
    );

    // Rent Trap Detector: compare lowest-rent listing vs #1 true-cost pick
    const lowestRentAlt = [...topResults].sort((a, b) => a.property.rent - b.property.rent)[0];
    let rentTrapWarning: string | undefined;
    if (
      lowestRentAlt &&
      lowestRentAlt.property._id !== topPick.property._id &&
      lowestRentAlt.property.rent < topPick.property.rent &&
      lowestRentAlt.cost.trueMonthlyCost >= topPick.cost.trueMonthlyCost - 400
    ) {
      const diffHrs = Number(
        (lowestRentAlt.cost.monthlyCommuteHours - topPick.cost.monthlyCommuteHours).toFixed(1)
      );
      if (diffHrs > 2) {
        rentTrapWarning = `Rent-trap alert: "${lowestRentAlt.property.title}" has ${formatINR(topPick.property.rent - lowestRentAlt.property.rent)} lower rent, yet costs nearly the same/more per month once travel is added (+${diffHrs} extra commute hrs/mo).`;
      }
    }

    const firstMonthTotal = topPick.property.rent + topPick.property.maintenance + topPick.cost.recurringParking;
    topPickInsights = {
      propertyTitle: topPick.property.title,
      moveInCashNeeded: topPick.property.deposit + firstMonthTotal,
      deposit: topPick.property.deposit,
      firstMonthTotal,
      modeBreakdown,
      rentTrapWarning,
    };
  }

  // Contextual smart follow-up chips
  const anchorShort = anchor.label.split(",")[0]!;
  const altMode: TransportMode = mode === "metro" ? "bike" : mode === "bike" ? "metro" : "metro";
  const followUpChips: string[] = [
    `What if I switch to ${altMode} instead of ${mode} near ${anchorShort}?`,
    maxBudget
      ? `Show alternatives under ${formatINR(Math.max(10000, maxBudget - 3000))} near ${anchorShort}`
      : `Find a 1BHK near ${anchorShort} under ₹20,000 including travel`,
    `Show homes within 25 minutes of ${anchorShort}`,
    `Save this search preset`,
  ];

  // Ask confirmation before saving a search if user requested it
  const asksToSave = /\b(save this search|remember this search|save my search)\b/i.test(input.message);
  const pendingConfirmation = asksToSave
    ? {
        type: "save_search" as const,
        label: `Save search “${anchor.label.split(",")[0]} • ${TRANSPORT_MODE_LABELS[mode]}” to your account?`,
        payload: {
          name: `${anchor.label.split(",")[0]} (${TRANSPORT_MODE_LABELS[mode]})`,
          anchor,
          mode,
          filters: {
            maxBudget,
            maxCommuteMinutes,
            bhk: intent.bhk,
            furnishing: intent.furnishing,
            amenities: intent.amenities,
          },
          assumptions: { commutingDaysPerMonth: commutingDays },
        },
      }
    : undefined;

  return {
    headline: rec.headline,
    explanation: rec.explanation,
    highlights: rec.highlights,
    tradeOffs: rec.tradeOffs,
    followUpSuggestion: rec.followUpSuggestion,
    followUpChips,
    results: topResults,
    timeline,
    appliedFilters: {
      anchor,
      mode,
      maxBudget,
      maxCommuteMinutes,
      bhk: intent.bhk,
      commutingDaysPerMonth: commutingDays,
    },
    scenarioComparison,
    topPickInsights,
    pendingConfirmation,
    aiEngine: intentUsedGrok || rec.usedGrok ? "grok_live" : "deterministic_fallback",
    toolCallsUsed,
  };
}
