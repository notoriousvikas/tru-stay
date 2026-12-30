import { notFound } from "next/navigation";
import { BENGALURU_ANCHORS, type TransportMode } from "@/lib/constants";
import { getPropertyByIdPublic, searchAndRankProperties } from "@/lib/db/property-service";
import { computeCommuteMatrix } from "@/lib/maps/google-maps";
import { calculateTrueMonthlyCost } from "@/lib/cost/engine";
import { computeValueScore } from "@/lib/ranking/score";
import { PropertyDetailClient } from "@/components/property/property-detail-client";

export const dynamic = "force-dynamic";

export default async function PropertyDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ anchor?: string; mode?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;

  const { property } = await getPropertyByIdPublic(id);
  if (!property) notFound();

  const preset = BENGALURU_ANCHORS.find((a) => a.placeId === sp.anchor) ?? BENGALURU_ANCHORS[0]!;
  const allowedModes: TransportMode[] = ["metro", "bus", "bike", "car", "cab", "walking"];
  const mode: TransportMode = allowedModes.includes(sp.mode as TransportMode) ? (sp.mode as TransportMode) : "metro";

  const commuteMap = await computeCommuteMatrix(
    [{ _id: property._id, lat: property.coordinates.lat, lng: property.coordinates.lng }],
    { placeId: preset.placeId, label: preset.label, lat: preset.lat, lng: preset.lng },
    mode,
    9
  );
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
    calculatedAt: commute.calculatedAt,
  });
  const score = computeValueScore(property, cost, {});

  const similarRes = await searchAndRankProperties({
    anchor: { placeId: preset.placeId, label: preset.label, lat: preset.lat, lng: preset.lng },
    mode,
    bhk: [property.bhk],
    limit: 6,
  });
  const similar = similarRes.items.filter((i) => i.property._id !== property._id).slice(0, 3);

  return (
    <PropertyDetailClient
      property={property}
      initialAnchorId={preset.placeId}
      initialMode={mode}
      initialCommute={commute}
      initialCost={cost}
      initialScore={score}
      similar={similar}
    />
  );
}
