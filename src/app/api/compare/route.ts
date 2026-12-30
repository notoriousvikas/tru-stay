import { NextResponse } from "next/server";
import { compareRequestSchema } from "@/schemas/search";
import { BENGALURU_ANCHORS } from "@/lib/constants";
import { getPropertiesByIds } from "@/lib/db/property-service";
import { computeCommuteMatrix } from "@/lib/maps/google-maps";
import { buildCostComparisonSummary, calculateTrueMonthlyCost } from "@/lib/cost/engine";
import { attachRankings, computeValueScore } from "@/lib/ranking/score";
import type { RankedPropertyResult } from "@/lib/types";

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = compareRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Select between 2 and 4 valid properties to compare.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const anchor = parsed.data.anchor ?? {
    placeId: BENGALURU_ANCHORS[0]!.placeId,
    label: BENGALURU_ANCHORS[0]!.label,
    lat: BENGALURU_ANCHORS[0]!.lat,
    lng: BENGALURU_ANCHORS[0]!.lng,
  };

  const properties = await getPropertiesByIds(parsed.data.propertyIds);
  if (properties.length < 2) {
    return NextResponse.json({ error: "At least 2 approved properties are required for comparison." }, { status: 404 });
  }

  const commutes = await computeCommuteMatrix(
    properties.map((p) => ({ _id: p._id, lat: p.coordinates.lat, lng: p.coordinates.lng })),
    anchor,
    parsed.data.mode,
    parsed.data.assumptions?.departureHour ?? 9
  );

  const prelims = properties.map((property) => {
    const commute = commutes.get(property._id)!;
    const cost = calculateTrueMonthlyCost({
      propertyId: property._id,
      rent: property.rent,
      maintenance: property.maintenance,
      parkingFee: property.parkingFee,
      deposit: property.deposit,
      distanceKm: commute.distanceKm,
      durationMinutes: commute.durationMinutes,
      mode: parsed.data.mode,
      fareFromApi: commute.fareFromApi,
      isRouteEstimated: commute.isEstimated,
      assumptions: parsed.data.assumptions,
      calculatedAt: commute.calculatedAt,
    });
    return { property, commute, cost };
  });

  const costs = prelims.map((p) => p.cost.trueMonthlyCost);
  const times = prelims.map((p) => p.cost.oneWayDurationMinutes);
  const stats = {
    minCost: Math.min(...costs),
    maxCost: Math.max(...costs),
    minCommute: Math.min(...times),
    maxCommute: Math.max(...times),
  };

  const ranked: RankedPropertyResult[] = attachRankings(
    prelims.map((item) => ({
      ...item,
      score: computeValueScore(item.property, item.cost, {}, stats),
    }))
  );

  const lowestTrueCost = [...ranked].sort((a, b) => a.cost.trueMonthlyCost - b.cost.trueMonthlyCost)[0]!;
  const shortestCommute = [...ranked].sort((a, b) => a.cost.oneWayDurationMinutes - b.cost.oneWayDurationMinutes)[0]!;
  const bestOverall = [...ranked].sort((a, b) => b.score.totalScore - a.score.totalScore)[0]!;
  const highestRent = [...ranked].sort((a, b) => b.cost.trueMonthlyCost - a.cost.trueMonthlyCost)[0]!;

  const summary = buildCostComparisonSummary(
    lowestTrueCost.cost,
    highestRent.cost,
    lowestTrueCost.property.title,
    highestRent.property.title
  );

  return NextResponse.json({
    anchor,
    mode: parsed.data.mode,
    items: ranked,
    winners: {
      lowestTrueCostId: lowestTrueCost.property._id,
      shortestCommuteId: shortestCommute.property._id,
      bestOverallId: bestOverall.property._id,
    },
    summary,
  });
}
