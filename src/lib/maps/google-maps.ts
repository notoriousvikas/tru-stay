import { BENGALURU_ANCHORS, type TransportMode } from "@/lib/constants";
import { hasLiveMapsServerKey, isDemoMode } from "@/lib/env";
import { tryConnectDB } from "@/lib/db/mongoose";
import { CommuteCache } from "@/models/CommuteCache";
import type { CommuteEstimate } from "@/lib/types";
import { estimateBengaluruRoute } from "./haversine";
import { recordApiEvent } from "@/lib/telemetry";

export interface RouteRequestProperty {
  _id: string;
  lat: number;
  lng: number;
}

export interface RouteAnchor {
  placeId: string;
  label: string;
  lat: number;
  lng: number;
}

const CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours (only when permitted)
const memoryRouteCache = new Map<string, { value: CommuteEstimate; expiresAt: number }>();

function buildCacheKey(propertyId: string, anchorPlaceId: string, mode: TransportMode, departureHour: number): string {
  return `${propertyId}::${anchorPlaceId}::${mode}::h${departureHour}`;
}

function mapModeToGoogleTravelMode(mode: TransportMode): string {
  switch (mode) {
    case "walking":
      return "WALK";
    case "bike":
      return "TWO_WHEELER";
    case "metro":
    case "bus":
      return "TRANSIT";
    case "car":
    case "cab":
    default:
      return "DRIVE";
  }
}

export async function resolveAnchorByQuery(query: string): Promise<RouteAnchor | null> {
  const q = query.trim().toLowerCase();
  if (!q) return null;

  const presetMatch = BENGALURU_ANCHORS.find(
    (a) =>
      a.label.toLowerCase().includes(q) ||
      a.shortName.toLowerCase().includes(q) ||
      a.locality.toLowerCase().includes(q) ||
      q.includes(a.shortName.toLowerCase()) ||
      q.includes(a.locality.toLowerCase())
  );
  if (presetMatch) {
    return {
      placeId: presetMatch.placeId,
      label: presetMatch.label,
      lat: presetMatch.lat,
      lng: presetMatch.lng,
    };
  }

  if (hasLiveMapsServerKey() && !isDemoMode()) {
    const started = Date.now();
    try {
      const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
      url.searchParams.set("address", `${query}, Bengaluru, India`);
      url.searchParams.set("key", process.env.GOOGLE_MAPS_SERVER_KEY!);
      const res = await fetch(url.toString(), { signal: AbortSignal.timeout(4500) });
      const data = await res.json();
      recordApiEvent({
        route: "maps/geocode",
        method: "GET",
        statusCode: res.status,
        durationMs: Date.now() - started,
        service: "maps",
      });
      if (data?.status === "OK" && data.results?.[0]?.geometry?.location) {
        const top = data.results[0];
        return {
          placeId: top.place_id || `geo_${q.replace(/\W+/g, "_")}`,
          label: top.formatted_address || query,
          lat: top.geometry.location.lat,
          lng: top.geometry.location.lng,
        };
      }
    } catch (err) {
      recordApiEvent({
        route: "maps/geocode",
        method: "GET",
        statusCode: 502,
        durationMs: Date.now() - started,
        service: "maps",
        errorMessage: err instanceof Error ? err.message : "Geocode timeout",
      });
    }
  }

  return null;
}

/**
 * Computes a route matrix for multiple properties to a single anchor.
 * - Deduplicates identical requests
 * - Checks memory + MongoDB CommuteCache before calling Google Maps
 * - Calls Google Routes Compute Route Matrix API in live mode (batched)
 * - Gracefully falls back to clearly labelled demo_estimate when API key is missing or quota fails
 *   (Never fabricates a live route!)
 */
export async function computeCommuteMatrix(
  properties: RouteRequestProperty[],
  anchor: RouteAnchor,
  mode: TransportMode,
  departureHour = 9
): Promise<Map<string, CommuteEstimate>> {
  const results = new Map<string, CommuteEstimate>();
  const now = Date.now();
  const missing: RouteRequestProperty[] = [];
  const seenIds = new Set<string>();

  for (const prop of properties) {
    if (seenIds.has(prop._id)) continue;
    seenIds.add(prop._id);
    const key = buildCacheKey(prop._id, anchor.placeId, mode, departureHour);
    const mem = memoryRouteCache.get(key);
    if (mem && mem.expiresAt > now) {
      results.set(prop._id, { ...mem.value, source: "commute_cache" });
    } else {
      missing.push(prop);
    }
  }

  if (missing.length === 0) return results;

  // Check MongoDB cache for remaining items if connected
  const stillMissing: RouteRequestProperty[] = [];
  const dbOk = await tryConnectDB();
  if (dbOk) {
    const keys = missing.map((p) => buildCacheKey(p._id, anchor.placeId, mode, departureHour));
    const cachedDocs = await CommuteCache.find({
      cacheKey: { $in: keys },
      expiresAt: { $gt: new Date() },
    })
      .lean()
      .catch(() => []);

    const docMap = new Map(cachedDocs.map((d) => [d.cacheKey, d]));
    for (const prop of missing) {
      const key = buildCacheKey(prop._id, anchor.placeId, mode, departureHour);
      const doc = docMap.get(key);
      if (doc) {
        const estimate: CommuteEstimate = {
          propertyId: prop._id,
          anchorPlaceId: anchor.placeId,
          anchorLabel: anchor.label,
          mode,
          distanceKm: doc.distanceKm,
          durationMinutes: doc.durationMinutes,
          source: "commute_cache",
          fareFromApi: doc.fareFromApi ?? null,
          routeSummary: doc.routeSummary,
          calculatedAt: new Date(doc.calculatedAt).toISOString(),
          departureHour,
          isEstimated: doc.fareSource !== "google_maps_live",
        };
        results.set(prop._id, estimate);
        memoryRouteCache.set(key, { value: estimate, expiresAt: new Date(doc.expiresAt).getTime() });
      } else {
        stillMissing.push(prop);
      }
    }
  } else {
    stillMissing.push(...missing);
  }

  if (stillMissing.length === 0) return results;

  // Try Google Maps Routes Compute Route Matrix API if server key is configured
  const canCallLiveMaps = hasLiveMapsServerKey();
  if (canCallLiveMaps) {
    const BATCH_SIZE = 20;
    for (let i = 0; i < stillMissing.length; i += BATCH_SIZE) {
      const batch = stillMissing.slice(i, i + BATCH_SIZE);
      const started = Date.now();
      try {
        const body = {
          origins: batch.map((p) => ({
            waypoint: {
              location: { latLng: { latitude: p.lat, longitude: p.lng } },
            },
          })),
          destinations: [
            {
              waypoint: {
                location: { latLng: { latitude: anchor.lat, longitude: anchor.lng } },
              },
            },
          ],
          travelMode: mapModeToGoogleTravelMode(mode),
          ...(mode === "car" || mode === "cab" || mode === "bike" ? { routingPreference: "TRAFFIC_AWARE" } : {}),
        };

        const res = await fetch("https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": process.env.GOOGLE_MAPS_SERVER_KEY!,
            "X-Goog-FieldMask": "originIndex,destinationIndex,duration,distanceMeters,status,condition",
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(6000),
        });

        recordApiEvent({
          route: "maps/computeRouteMatrix",
          method: "POST",
          statusCode: res.status,
          durationMs: Date.now() - started,
          service: "maps",
          errorMessage: res.ok ? undefined : `Routes API returned HTTP ${res.status}`,
        });

        if (res.ok) {
          const rows = (await res.json()) as Array<{
            originIndex?: number;
            distanceMeters?: number;
            duration?: string;
            condition?: string;
          }>;

          const toPersist: Array<Record<string, unknown>> = [];
          for (const row of rows) {
            const idx = row.originIndex ?? -1;
            const prop = batch[idx];
            if (!prop || !row.distanceMeters || !row.duration || row.condition !== "ROUTE_EXISTS") continue;
            const seconds = parseInt(row.duration.replace("s", ""), 10);
            if (!Number.isFinite(seconds)) continue;

            const estimate: CommuteEstimate = {
              propertyId: prop._id,
              anchorPlaceId: anchor.placeId,
              anchorLabel: anchor.label,
              mode,
              distanceKm: Number((row.distanceMeters / 1000).toFixed(1)),
              durationMinutes: Math.max(1, Math.round(seconds / 60)),
              source: "google_maps_live",
              fareFromApi: null,
              routeSummary: "Google Maps Routes API",
              calculatedAt: new Date().toISOString(),
              departureHour,
              isEstimated: false,
            };

            const key = buildCacheKey(prop._id, anchor.placeId, mode, departureHour);
            results.set(prop._id, estimate);
            memoryRouteCache.set(key, { value: estimate, expiresAt: Date.now() + CACHE_TTL_MS });
            toPersist.push({
              updateOne: {
                filter: { cacheKey: key },
                update: {
                  $set: {
                    cacheKey: key,
                    propertyId: prop._id,
                    anchorPlaceId: anchor.placeId,
                    mode,
                    departureHour,
                    distanceKm: estimate.distanceKm,
                    durationMinutes: estimate.durationMinutes,
                    fareFromApi: null,
                    fareSource: "google_maps_live",
                    routeSummary: estimate.routeSummary,
                    calculatedAt: new Date(),
                    expiresAt: new Date(Date.now() + CACHE_TTL_MS),
                  },
                },
                upsert: true,
              },
            });
          }

          if (dbOk && toPersist.length > 0) {
            await CommuteCache.bulkWrite(toPersist as never[]).catch(() => {});
          }
        }
      } catch (err) {
        recordApiEvent({
          route: "maps/computeRouteMatrix",
          method: "POST",
          statusCode: 502,
          durationMs: Date.now() - started,
          service: "maps",
          errorMessage: err instanceof Error ? err.message : "Route matrix failure",
        });
      }
    }
  }

  // Graceful demo estimate fallback for any unresolved property
  const fallbackWrites: Array<Record<string, unknown>> = [];
  for (const prop of stillMissing) {
    if (results.has(prop._id)) continue;
    const est = estimateBengaluruRoute(prop.lat, prop.lng, anchor.lat, anchor.lng, mode, departureHour);
    const estimate: CommuteEstimate = {
      propertyId: prop._id,
      anchorPlaceId: anchor.placeId,
      anchorLabel: anchor.label,
      mode,
      distanceKm: est.distanceKm,
      durationMinutes: est.durationMinutes,
      source: "demo_estimate",
      fareFromApi: null,
      routeSummary: est.routeSummary,
      calculatedAt: new Date().toISOString(),
      departureHour,
      isEstimated: true,
    };
    const key = buildCacheKey(prop._id, anchor.placeId, mode, departureHour);
    results.set(prop._id, estimate);
    memoryRouteCache.set(key, { value: estimate, expiresAt: Date.now() + CACHE_TTL_MS });
    if (dbOk) {
      fallbackWrites.push({
        updateOne: {
          filter: { cacheKey: key },
          update: {
            $set: {
              cacheKey: key,
              propertyId: prop._id,
              anchorPlaceId: anchor.placeId,
              mode,
              departureHour,
              distanceKm: estimate.distanceKm,
              durationMinutes: estimate.durationMinutes,
              fareFromApi: null,
              fareSource: "demo_estimate",
              routeSummary: estimate.routeSummary,
              calculatedAt: new Date(),
              expiresAt: new Date(Date.now() + CACHE_TTL_MS),
            },
          },
          upsert: true,
        },
      });
    }
  }

  if (dbOk && fallbackWrites.length > 0) {
    await CommuteCache.bulkWrite(fallbackWrites as never[]).catch(() => {});
  }

  return results;
}
