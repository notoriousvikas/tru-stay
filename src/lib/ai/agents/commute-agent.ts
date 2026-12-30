import { TOOL_REGISTRY } from "@/lib/ai/tools/registry";
import type { RouteAnchor } from "@/lib/maps/google-maps";
import type { TransportMode } from "@/lib/constants";
import type { CommuteEstimate, PropertyDTO } from "@/lib/types";

/**
 * Commute Agent: calls getCommuteMatrix for shortlisted properties
 * and reports route source freshness (live vs cached vs demo estimate).
 */
export async function runCommuteAgent(
  properties: PropertyDTO[],
  anchor: RouteAnchor,
  mode: TransportMode,
  departureHour = 9
): Promise<{
  commutes: Map<string, CommuteEstimate>;
  sourceSummary: string;
  liveCount: number;
  demoCount: number;
  cacheCount: number;
}> {
  const commutes = await TOOL_REGISTRY.getCommuteMatrix.execute({
    properties: properties.map((p) => ({
      _id: p._id,
      lat: p.coordinates.lat,
      lng: p.coordinates.lng,
    })),
    anchor,
    mode,
    departureHour,
  });

  let liveCount = 0;
  let demoCount = 0;
  let cacheCount = 0;
  for (const est of commutes.values()) {
    if (est.source === "google_maps_live") liveCount += 1;
    else if (est.source === "commute_cache") cacheCount += 1;
    else demoCount += 1;
  }

  const parts: string[] = [];
  if (liveCount > 0) parts.push(`${liveCount} live Google Maps routes`);
  if (cacheCount > 0) parts.push(`${cacheCount} cached routes`);
  if (demoCount > 0) parts.push(`${demoCount} simulated demo estimates`);

  return {
    commutes,
    sourceSummary: parts.join(", ") || "No routes computed",
    liveCount,
    demoCount,
    cacheCount,
  };
}
