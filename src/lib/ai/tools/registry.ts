import { z } from "zod";
import { BENGALURU_ANCHORS, type CostAssumptions, type TransportMode } from "@/lib/constants";
import { getPropertiesByIds, loadApprovedProperties } from "@/lib/db/property-service";
import { computeCommuteMatrix, resolveAnchorByQuery, type RouteAnchor } from "@/lib/maps/google-maps";
import { calculateTrueMonthlyCost } from "@/lib/cost/engine";
import { attachRankings, computeValueScore } from "@/lib/ranking/score";
import { tryConnectDB } from "@/lib/db/mongoose";
import { User } from "@/models/User";
import { isValidObjectId } from "@/lib/utils";
import type { CommuteEstimate, PropertyDTO, RankedPropertyResult, TrueCostBreakdown } from "@/lib/types";
import { furnishingSchema, transportModeSchema } from "@/schemas/auth";

export const resolveAnchorInputSchema = z.object({
  query: z.string().min(1).max(160),
});

export const searchPropertiesInputSchema = z.object({
  locality: z.string().max(80).optional(),
  query: z.string().max(160).optional(),
  bhk: z.array(z.number().int().min(1).max(4)).optional(),
  furnishing: z.array(furnishingSchema).optional(),
  amenities: z.array(z.string().max(40)).optional(),
});

export const getCommuteMatrixInputSchema = z.object({
  properties: z.array(z.object({ _id: z.string(), lat: z.number(), lng: z.number() })).max(60),
  anchor: z.object({ placeId: z.string(), label: z.string(), lat: z.number(), lng: z.number() }),
  mode: transportModeSchema,
  departureHour: z.number().int().min(0).max(23).default(9),
});

export const calculateTrueCostInputSchema = z.object({
  propertyId: z.string(),
  rent: z.number().min(0),
  maintenance: z.number().min(0),
  parkingFee: z.number().min(0),
  deposit: z.number().min(0),
  distanceKm: z.number().min(0),
  durationMinutes: z.number().min(0),
  mode: transportModeSchema,
  fareFromApi: z.number().nullable().optional(),
  isRouteEstimated: z.boolean().default(true),
  assumptions: z.record(z.string(), z.unknown()).optional(),
});

export const comparePropertiesInputSchema = z.object({
  propertyIds: z.array(z.string()).min(1).max(4),
  anchor: z.object({ placeId: z.string(), label: z.string(), lat: z.number(), lng: z.number() }),
  mode: transportModeSchema,
  commutingDaysPerMonth: z.number().int().min(1).max(31).default(22),
});

export const rankPropertiesInputSchema = z.object({
  maxBudget: z.number().finite().min(3000).max(300000).optional(),
  maxCommuteMinutes: z.number().finite().min(5).max(180).optional(),
  desiredAmenities: z.array(z.string()).optional(),
  preferredBhk: z.array(z.number().int().min(1).max(4)).optional(),
  preferredFurnishing: z.array(furnishingSchema).optional(),
  preferredLocalities: z.array(z.string()).optional(),
  includeOverBudget: z.boolean().default(false),
});

export const getSavedPreferencesInputSchema = z.object({
  userId: z.string().optional(),
});

export type ToolName =
  | "searchProperties"
  | "resolveAnchor"
  | "getCommuteMatrix"
  | "calculateTrueCost"
  | "compareProperties"
  | "rankProperties"
  | "getSavedPreferences";

export const TOOL_REGISTRY = {
  resolveAnchor: {
    name: "resolveAnchor" as const,
    description: "Resolve a Bengaluru workplace, college, or metro hub into coordinates.",
    async execute(raw: unknown): Promise<RouteAnchor | null> {
      const input = resolveAnchorInputSchema.parse(raw);
      return resolveAnchorByQuery(input.query);
    },
  },
  searchProperties: {
    name: "searchProperties" as const,
    description: "Search approved rental listings from the verified database.",
    async execute(raw: unknown): Promise<{ properties: PropertyDTO[]; dataSource: string }> {
      const input = searchPropertiesInputSchema.parse(raw);
      return loadApprovedProperties(input);
    },
  },
  getCommuteMatrix: {
    name: "getCommuteMatrix" as const,
    description: "Compute commute distance and duration from shortlisted properties to an anchor.",
    async execute(raw: unknown): Promise<Map<string, CommuteEstimate>> {
      const input = getCommuteMatrixInputSchema.parse(raw);
      return computeCommuteMatrix(input.properties, input.anchor, input.mode, input.departureHour);
    },
  },
  calculateTrueCost: {
    name: "calculateTrueCost" as const,
    description: "Run deterministic True Monthly Cost calculation for a property.",
    async execute(raw: unknown): Promise<TrueCostBreakdown> {
      const input = calculateTrueCostInputSchema.parse(raw);
      return calculateTrueMonthlyCost({
        ...input,
        assumptions: input.assumptions as Partial<CostAssumptions>,
      });
    },
  },
  compareProperties: {
    name: "compareProperties" as const,
    description: "Compare 2 to 4 approved properties side by side with commute and true cost.",
    async execute(raw: unknown): Promise<RankedPropertyResult[]> {
      const input = comparePropertiesInputSchema.parse(raw);
      const props = await getPropertiesByIds(input.propertyIds);
      if (props.length === 0) return [];
      const commuteMap = await computeCommuteMatrix(
        props.map((p) => ({ _id: p._id, lat: p.coordinates.lat, lng: p.coordinates.lng })),
        input.anchor,
        input.mode,
        9
      );
      const items: RankedPropertyResult[] = props.map((property) => {
        const commute = commuteMap.get(property._id)!;
        const cost = calculateTrueMonthlyCost({
          propertyId: property._id,
          rent: property.rent,
          maintenance: property.maintenance,
          parkingFee: property.parkingFee,
          deposit: property.deposit,
          distanceKm: commute.distanceKm,
          durationMinutes: commute.durationMinutes,
          mode: input.mode,
          fareFromApi: commute.fareFromApi,
          isRouteEstimated: commute.isEstimated,
          assumptions: { commutingDaysPerMonth: input.commutingDaysPerMonth },
          calculatedAt: commute.calculatedAt,
        });
        const score = computeValueScore(property, cost, {});
        return { property, commute, cost, score };
      });
      return attachRankings(items);
    },
  },
  rankProperties: {
    name: "rankProperties" as const,
    description: "Rank eligible properties using the explainable 0–100 Best Value Score.",
    execute(
      raw: unknown,
      candidates: Array<{ property: PropertyDTO; commute: CommuteEstimate; cost: TrueCostBreakdown }>
    ): RankedPropertyResult[] {
      const input = rankPropertiesInputSchema.parse(raw);
      const costs = candidates.map((c) => c.cost.trueMonthlyCost);
      const commutes = candidates.map((c) => c.cost.oneWayDurationMinutes);
      const stats = {
        minCost: costs.length ? Math.min(...costs) : 0,
        maxCost: costs.length ? Math.max(...costs) : 50000,
        minCommute: commutes.length ? Math.min(...commutes) : 0,
        maxCommute: commutes.length ? Math.max(...commutes) : 90,
      };
      const scored = candidates.map((c) => ({
        ...c,
        score: computeValueScore(
          c.property,
          c.cost,
          {
            maxBudget: input.maxBudget,
            maxCommuteMinutes: input.maxCommuteMinutes,
            desiredAmenities: input.desiredAmenities,
            preferredBhk: input.preferredBhk,
            preferredFurnishing: input.preferredFurnishing,
            preferredLocalities: input.preferredLocalities,
          },
          stats
        ),
      }));
      const filtered = input.includeOverBudget ? scored : scored.filter((s) => s.score.satisfiesConstraints);
      return attachRankings(filtered).sort((a, b) => {
        if (a.score.satisfiesConstraints !== b.score.satisfiesConstraints) {
          return a.score.satisfiesConstraints ? -1 : 1;
        }
        return b.score.totalScore - a.score.totalScore || a.cost.trueMonthlyCost - b.cost.trueMonthlyCost;
      });
    },
  },
  getSavedPreferences: {
    name: "getSavedPreferences" as const,
    description: "Read the signed-in renter's saved preferences without modifying them.",
    async execute(raw: unknown): Promise<{
      anchor?: RouteAnchor;
      maxTrueMonthlyBudget?: number;
      maxCommuteMinutes?: number;
      preferredBhk?: number[];
      transportMode?: TransportMode;
      commutingDaysPerMonth?: number;
      preferredAmenities?: string[];
    }> {
      const input = getSavedPreferencesInputSchema.parse(raw);
      if (!input.userId || !isValidObjectId(input.userId)) return {};
      const ok = await tryConnectDB();
      if (!ok) return {};
      const user = await User.findById(input.userId).select("preferences").lean();
      if (!user?.preferences) return {};
      return {
        anchor: user.preferences.anchor?.lat ? user.preferences.anchor : undefined,
        maxTrueMonthlyBudget: user.preferences.maxTrueMonthlyBudget,
        maxCommuteMinutes: user.preferences.maxCommuteMinutes,
        preferredBhk: user.preferences.preferredBhk,
        transportMode: user.preferences.transportMode,
        commutingDaysPerMonth: user.preferences.commutingDaysPerMonth,
        preferredAmenities: user.preferences.preferredAmenities,
      };
    },
  },
};

export function findAnchorByPlaceId(placeId?: string): RouteAnchor | null {
  if (!placeId) return null;
  const preset = BENGALURU_ANCHORS.find((a) => a.placeId === placeId);
  if (!preset) return null;
  return { placeId: preset.placeId, label: preset.label, lat: preset.lat, lng: preset.lng };
}
