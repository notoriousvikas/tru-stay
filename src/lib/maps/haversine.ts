import type { TransportMode } from "@/lib/constants";

const EARTH_RADIUS_KM = 6371;

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Estimates realistic Bengaluru road distance & peak/off-peak duration
 * for clearly labelled DEMO MODE when Google Maps API keys are not configured.
 */
export function estimateBengaluruRoute(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  mode: TransportMode,
  departureHour = 9
): { distanceKm: number; durationMinutes: number; routeSummary: string } {
  const straightKm = haversineDistanceKm(originLat, originLng, destLat, destLng);

  // Typical Bengaluru urban road detour factor (1.28–1.42 depending on mode)
  const detourFactor = mode === "walking" ? 1.2 : mode === "metro" ? 1.24 : 1.36;
  const distanceKm = Number(Math.max(0.4, straightKm * detourFactor).toFixed(1));

  const isPeak =
    (departureHour >= 8 && departureHour <= 11) || (departureHour >= 17 && departureHour <= 21);
  const trafficFactor = isPeak ? 1.35 : 1.0;

  let avgSpeedKmph: number;
  let fixedOverheadMin: number;
  let routeSummary: string;

  switch (mode) {
    case "walking":
      avgSpeedKmph = 4.6;
      fixedOverheadMin = 1;
      routeSummary = "Simulated walking path (Demo estimate)";
      break;
    case "metro":
      avgSpeedKmph = isPeak ? 26 : 30;
      fixedOverheadMin = distanceKm < 2.2 ? 6 : 12; // walk + platform wait + last-mile
      routeSummary = "Simulated Metro + last-mile (Demo estimate)";
      break;
    case "bus":
      avgSpeedKmph = (isPeak ? 15 : 21) / (trafficFactor > 1 ? 1.08 : 1);
      fixedOverheadMin = 9; // stop walk + wait
      routeSummary = "Simulated BMTC corridor (Demo estimate)";
      break;
    case "bike":
      avgSpeedKmph = (isPeak ? 22 : 30) / (trafficFactor > 1 ? 1.12 : 1);
      fixedOverheadMin = 4;
      routeSummary = "Simulated two-wheeler road route (Demo estimate)";
      break;
    case "car":
      avgSpeedKmph = (isPeak ? 16 : 25) / (trafficFactor > 1 ? 1.12 : 1);
      fixedOverheadMin = 6;
      routeSummary = "Simulated peak/off-peak driving route (Demo estimate)";
      break;
    case "cab":
      avgSpeedKmph = (isPeak ? 16 : 25) / (trafficFactor > 1 ? 1.12 : 1);
      fixedOverheadMin = 8; // pickup wait
      routeSummary = "Simulated cab/auto route incl. pickup (Demo estimate)";
      break;
  }

  const durationMinutes = Math.max(4, Math.round((distanceKm / avgSpeedKmph) * 60 + fixedOverheadMin));
  return { distanceKm, durationMinutes, routeSummary };
}
