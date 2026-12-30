import { tryConnectDB } from "@/lib/db/mongoose";
import { getDemoFallbackProperties } from "@/lib/data/seed-properties";
import { isDemoMode } from "@/lib/env";
import { escapeRegex, isValidObjectId } from "@/lib/utils";
import { Property } from "@/models/Property";
import { AdCampaign } from "@/models/AdCampaign";
import { BENGALURU_ANCHORS, type CostAssumptions, type FurnishingType, type TransportMode } from "@/lib/constants";
import type { PropertyDTO, RankedPropertyResult } from "@/lib/types";
import { computeCommuteMatrix, type RouteAnchor } from "@/lib/maps/google-maps";
import { calculateTrueMonthlyCost } from "@/lib/cost/engine";
import { attachRankings, computeValueScore } from "@/lib/ranking/score";
import {
  serverCacheGet,
  serverCacheInvalidatePrefix,
  serverCacheSet,
} from "@/lib/cache/server-cache";

const PUBLIC_LISTINGS_TTL_MS = 60_000; // 60s TTL for approved catalog
const SEARCH_RESULT_TTL_MS = 30_000; // 30s TTL for identical searches

export function invalidatePropertyCache(): void {
  serverCacheInvalidatePrefix("properties:");
  serverCacheInvalidatePrefix("search:");
  serverCacheInvalidatePrefix("areas:");
}

export function serializePropertyDoc(doc: unknown): PropertyDTO {
  const raw = doc as Record<string, unknown>;
  const loc = raw.location as { coordinates?: [number, number] } | undefined;
  const coords = loc?.coordinates ?? [77.6408, 12.9784];
  return {
    _id: String(raw._id),
    ownerId: String(raw.ownerId),
    ownerName: typeof raw.ownerName === "string" ? raw.ownerName : undefined,
    title: String(raw.title ?? ""),
    description: String(raw.description ?? ""),
    address: String(raw.address ?? ""),
    locality: String(raw.locality ?? ""),
    coordinates: {
      lng: Number(coords[0] ?? 77.6408),
      lat: Number(coords[1] ?? 12.9784),
    },
    bhk: Number(raw.bhk ?? 1),
    areaSqFt: Number(raw.areaSqFt ?? 650),
    rent: Number(raw.rent ?? 0),
    maintenance: Number(raw.maintenance ?? 0),
    parkingFee: Number(raw.parkingFee ?? 0),
    deposit: Number(raw.deposit ?? 0),
    furnishing: (raw.furnishing as FurnishingType) ?? "semi-furnished",
    amenities: Array.isArray(raw.amenities) ? raw.amenities.map(String) : [],
    images: Array.isArray(raw.images)
      ? raw.images.map((img) => {
          const i = img as { url?: string; alt?: string; credit?: string };
          return {
            url: String(i.url ?? "/images/properties/living-modern-1.jpg"),
            alt: String(i.alt ?? "Property image"),
            credit: i.credit,
          };
        })
      : [{ url: "/images/properties/living-modern-1.jpg", alt: "Property image" }],
    status: (raw.status as PropertyDTO["status"]) ?? "approved",
    rejectionReason: typeof raw.rejectionReason === "string" ? raw.rejectionReason : undefined,
    viewsCount: Number(raw.viewsCount ?? 0),
    savesCount: Number(raw.savesCount ?? 0),
    isDemoData: Boolean(raw.isDemoData),
    availableFrom: typeof raw.availableFrom === "string" ? raw.availableFrom : undefined,
    createdAt: raw.createdAt ? new Date(raw.createdAt as string | Date).toISOString() : new Date().toISOString(),
    updatedAt: raw.updatedAt ? new Date(raw.updatedAt as string | Date).toISOString() : new Date().toISOString(),
  };
}

export interface SearchApprovedOptions {
  anchor?: RouteAnchor;
  query?: string;
  locality?: string;
  maxBudget?: number;
  budgetType?: "true_cost" | "rent_only";
  bhk?: number[];
  furnishing?: FurnishingType[];
  amenities?: string[];
  maxCommuteMinutes?: number;
  mode?: TransportMode;
  assumptions?: Partial<CostAssumptions>;
  sortBy?: "best_value" | "true_cost" | "rent" | "commute";
  includeOverBudget?: boolean;
  page?: number;
  limit?: number;
}

export async function loadApprovedProperties(filters?: {
  locality?: string;
  query?: string;
  bhk?: number[];
  furnishing?: FurnishingType[];
  amenities?: string[];
}): Promise<{ properties: PropertyDTO[]; dataSource: "mongodb" | "demo_fallback" }> {
  const cacheKey = `properties:approved:${JSON.stringify(filters ?? {})}`;
  const cached = serverCacheGet<{ properties: PropertyDTO[]; dataSource: "mongodb" | "demo_fallback" }>(cacheKey);
  if (cached) return cached;

  const connected = await tryConnectDB();
  if (connected) {
    const mongoFilter: Record<string, unknown> = { status: "approved" };
    if (filters?.locality) {
      mongoFilter.locality = new RegExp(`^${escapeRegex(filters.locality)}$`, "i");
    }
    if (filters?.bhk && filters.bhk.length > 0) {
      mongoFilter.bhk = { $in: filters.bhk };
    }
    if (filters?.furnishing && filters.furnishing.length > 0) {
      mongoFilter.furnishing = { $in: filters.furnishing };
    }
    if (filters?.amenities && filters.amenities.length > 0) {
      mongoFilter.amenities = { $all: filters.amenities };
    }
    if (filters?.query) {
      const rx = new RegExp(escapeRegex(filters.query), "i");
      mongoFilter.$or = [{ title: rx }, { locality: rx }, { address: rx }, { description: rx }];
    }

    const docs = await Property.find(mongoFilter).sort({ createdAt: -1 }).limit(120).lean();
    if (docs.length > 0 || !isDemoMode()) {
      const result = {
        properties: docs.map((d) => serializePropertyDoc(d)),
        dataSource: "mongodb" as const,
      };
      serverCacheSet(cacheKey, result, PUBLIC_LISTINGS_TTL_MS);
      return result;
    }
  }

  // Fallback read-only catalog strictly when DB is unavailable / unseeded in DEMO_MODE
  let list = getDemoFallbackProperties().filter((p) => p.status === "approved");
  if (filters?.locality) {
    const loc = filters.locality.toLowerCase();
    list = list.filter((p) => p.locality.toLowerCase() === loc);
  }
  if (filters?.bhk && filters.bhk.length > 0) {
    list = list.filter((p) => filters.bhk!.includes(p.bhk));
  }
  if (filters?.furnishing && filters.furnishing.length > 0) {
    list = list.filter((p) => filters.furnishing!.includes(p.furnishing));
  }
  if (filters?.amenities && filters.amenities.length > 0) {
    const required = filters.amenities.map((a) => a.toLowerCase());
    list = list.filter((p) => {
      const have = new Set(p.amenities.map((a) => a.toLowerCase()));
      return required.every((r) => have.has(r));
    });
  }
  if (filters?.query) {
    const q = filters.query.toLowerCase();
    list = list.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.locality.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q)
    );
  }
  return { properties: list, dataSource: "demo_fallback" };
}

export async function getPropertyByIdPublic(id: string): Promise<{ property: PropertyDTO | null; dataSource: "mongodb" | "demo_fallback" }> {
  const cacheKey = `properties:byId:${id}`;
  const cached = serverCacheGet<{ property: PropertyDTO | null; dataSource: "mongodb" | "demo_fallback" }>(cacheKey);
  if (cached) return cached;

  const connected = await tryConnectDB();
  if (connected && isValidObjectId(id)) {
    const doc = await Property.findById(id).lean();
    if (doc) {
      const result = { property: serializePropertyDoc(doc), dataSource: "mongodb" as const };
      if (doc.status === "approved") serverCacheSet(cacheKey, result, PUBLIC_LISTINGS_TTL_MS);
      return result;
    }
  }
  if (isDemoMode()) {
    const fallback = getDemoFallbackProperties().find((p) => p._id === id);
    if (fallback) return { property: fallback, dataSource: "demo_fallback" };
  }
  return { property: null, dataSource: connected ? "mongodb" : "demo_fallback" };
}

export async function getPropertiesByIds(ids: string[]): Promise<PropertyDTO[]> {
  const cleanIds = [...new Set(ids.filter(Boolean))];
  if (cleanIds.length === 0) return [];
  const connected = await tryConnectDB();
  if (connected) {
    const objectIds = cleanIds.filter(isValidObjectId);
    if (objectIds.length > 0) {
      const docs = await Property.find({ _id: { $in: objectIds }, status: "approved" }).lean();
      if (docs.length > 0) {
        const mapped = docs.map((d) => serializePropertyDoc(d));
        return cleanIds.map((id) => mapped.find((p) => p._id === id)).filter((p): p is PropertyDTO => Boolean(p));
      }
    }
  }
  const fallback = getDemoFallbackProperties().filter((p) => cleanIds.includes(p._id));
  return cleanIds.map((id) => fallback.find((p) => p._id === id)).filter((p): p is PropertyDTO => Boolean(p));
}

export async function searchAndRankProperties(options: SearchApprovedOptions) {
  const started = Date.now();
  const anchor: RouteAnchor = options.anchor ?? {
    placeId: BENGALURU_ANCHORS[0]!.placeId,
    label: BENGALURU_ANCHORS[0]!.label,
    lat: BENGALURU_ANCHORS[0]!.lat,
    lng: BENGALURU_ANCHORS[0]!.lng,
  };
  const mode: TransportMode = options.mode ?? "metro";
  const departureHour = options.assumptions?.departureHour ?? 9;

  const searchCacheKey = `search:${JSON.stringify({
    anchor: anchor.placeId,
    mode,
    departureHour,
    locality: options.locality,
    query: options.query,
    maxBudget: options.maxBudget,
    budgetType: options.budgetType,
    bhk: options.bhk,
    furnishing: options.furnishing,
    amenities: options.amenities,
    maxCommuteMinutes: options.maxCommuteMinutes,
    sortBy: options.sortBy,
    includeOverBudget: options.includeOverBudget,
    page: options.page,
    limit: options.limit,
    days: options.assumptions?.commutingDaysPerMonth,
  })}`;
  const cachedSearch = serverCacheGet<Awaited<ReturnType<typeof runSearchInternal>>>(searchCacheKey);
  if (cachedSearch) {
    return { ...cachedSearch, latencyMs: Math.max(1, Date.now() - started) };
  }
  const result = await runSearchInternal(options, anchor, mode, departureHour, started);
  serverCacheSet(searchCacheKey, result, SEARCH_RESULT_TTL_MS);
  return result;
}

async function runSearchInternal(
  options: SearchApprovedOptions,
  anchor: RouteAnchor,
  mode: TransportMode,
  departureHour: number,
  started: number
) {
  const { properties, dataSource } = await loadApprovedProperties({
    locality: options.locality,
    query: options.query,
    bhk: options.bhk,
    furnishing: options.furnishing,
    amenities: options.amenities,
  });

  const commuteMap = await computeCommuteMatrix(
    properties.map((p) => ({ _id: p._id, lat: p.coordinates.lat, lng: p.coordinates.lng })),
    anchor,
    mode,
    departureHour
  );

  // Calculate True Monthly Cost for all candidate properties
  const preliminaries = properties.map((property) => {
    const commute = commuteMap.get(property._id)!;
    const cost = calculateTrueMonthlyCost({
      propertyId: property._id,
      rent: property.rent,
      maintenance: property.maintenance,
      parkingFee: property.parkingFee,
      deposit: property.deposit,
      distanceKm: commute.distanceKm,
      durationMinutes: commute.durationMinutes,
      mode,
      fareFromApi: commute.fareFromApi,
      isRouteEstimated: commute.isEstimated,
      assumptions: options.assumptions,
      calculatedAt: commute.calculatedAt,
    });
    return { property, commute, cost };
  });

  const costs = preliminaries.map((p) => p.cost.trueMonthlyCost);
  const commutes = preliminaries.map((p) => p.cost.oneWayDurationMinutes);
  const stats = {
    minCost: costs.length ? Math.min(...costs) : 0,
    maxCost: costs.length ? Math.max(...costs) : 50000,
    minCommute: commutes.length ? Math.min(...commutes) : 0,
    maxCommute: commutes.length ? Math.max(...commutes) : 90,
  };

  const ranked: RankedPropertyResult[] = preliminaries.map((item) => {
    const effectiveMaxBudget =
      options.budgetType === "rent_only" ? undefined : options.maxBudget;
    const score = computeValueScore(
      item.property,
      item.cost,
      {
        maxBudget: effectiveMaxBudget,
        maxCommuteMinutes: options.maxCommuteMinutes,
        desiredAmenities: options.amenities,
        preferredBhk: options.bhk,
        preferredFurnishing: options.furnishing,
        preferredLocalities: options.locality ? [options.locality] : undefined,
      },
      stats
    );

    if (options.budgetType === "rent_only" && options.maxBudget !== undefined && item.property.rent > options.maxBudget) {
      score.satisfiesConstraints = false;
      score.label = "Over Constraint";
      score.totalScore = Math.min(score.totalScore, 49);
      score.constraintViolations.push(`Rent (₹${item.property.rent.toLocaleString("en-IN")}) exceeds ₹${options.maxBudget.toLocaleString("en-IN")}`);
    }

    return { ...item, score };
  });

  // Apply hard constraints before returning unless explicitly requesting over-budget alternatives
  const eligible = ranked.filter((r) => r.score.satisfiesConstraints);
  const filtered = options.includeOverBudget ? ranked : eligible;
  const withRanks = attachRankings(filtered);

  const sortBy = options.sortBy ?? "best_value";
  withRanks.sort((a, b) => {
    if (sortBy === "true_cost") return a.cost.trueMonthlyCost - b.cost.trueMonthlyCost;
    if (sortBy === "rent") return a.property.rent - b.property.rent;
    if (sortBy === "commute") return a.cost.oneWayDurationMinutes - b.cost.oneWayDurationMinutes;
    if (a.score.satisfiesConstraints !== b.score.satisfiesConstraints) {
      return a.score.satisfiesConstraints ? -1 : 1;
    }
    return b.score.totalScore - a.score.totalScore || a.cost.trueMonthlyCost - b.cost.trueMonthlyCost;
  });

  // Pin active Sponsored Ads right on top of results (when connected to MongoDB)
  let ordered = withRanks;
  if (dataSource === "mongodb") {
    try {
      const now = new Date();
      const activeAds = await AdCampaign.find({
        status: "active",
        endsAt: { $gt: now },
      })
        .select("_id propertyId headline createdAt")
        .sort({ createdAt: -1 })
        .lean();

      if (activeAds.length > 0) {
        const adMap = new Map<string, { adId: string; headline: string }>();
        for (const ad of activeAds) {
          const pid = String(ad.propertyId);
          if (!adMap.has(pid)) {
            adMap.set(pid, { adId: String(ad._id), headline: ad.headline || "" });
          }
        }
        const sponsored: RankedPropertyResult[] = [];
        const organic: RankedPropertyResult[] = [];
        for (const item of withRanks) {
          const match = adMap.get(item.property._id);
          if (match) {
            sponsored.push({
              ...item,
              isSponsored: true,
              adId: match.adId,
              adHeadline: match.headline,
            });
          } else {
            organic.push(item);
          }
        }
        ordered = [...sponsored, ...organic];
      }
    } catch {
      // Never break search if ad lookup fails
    }
  }

  const page = Math.max(1, options.page ?? 1);
  const limit = Math.min(50, Math.max(1, options.limit ?? 12));
  const total = ordered.length;
  const start = (page - 1) * limit;
  const paged = ordered.slice(start, start + limit);

  // Fire-and-forget impression count for sponsored items shown on this page
  const shownAdIds = paged
    .filter((i) => i.isSponsored && i.adId && isValidObjectId(i.adId))
    .map((i) => i.adId!);
  if (shownAdIds.length > 0) {
    AdCampaign.updateMany({ _id: { $in: shownAdIds } }, { $inc: { impressions: 1 } }).catch(() => {});
  }

  const hasLiveMaps = withRanks.some((r) => r.commute.source === "google_maps_live");

  return {
    items: paged,
    allMatchedCount: total,
    eligibleCount: eligible.length,
    totalCatalogScanned: properties.length,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    anchor,
    mode,
    dataSource,
    routeMode: hasLiveMaps ? ("google_maps_live" as const) : ("demo_estimate" as const),
    latencyMs: Date.now() - started,
  };
}
