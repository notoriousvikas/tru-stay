import { NextResponse } from "next/server";
import { BENGALURU_ANCHORS, type TransportMode } from "@/lib/constants";
import { searchAndRankProperties } from "@/lib/db/property-service";
import { transportModeSchema } from "@/schemas/auth";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const anchorPlaceId = searchParams.get("anchorPlaceId");
  const modeRaw = searchParams.get("mode") || "metro";
  const parsedMode = transportModeSchema.safeParse(modeRaw);
  const mode: TransportMode = parsedMode.success ? parsedMode.data : "metro";
  const preset = BENGALURU_ANCHORS.find((a) => a.placeId === anchorPlaceId) ?? BENGALURU_ANCHORS[0]!;

  const result = await searchAndRankProperties({
    anchor: { placeId: preset.placeId, label: preset.label, lat: preset.lat, lng: preset.lng },
    mode,
    limit: 50,
    page: 1,
    includeOverBudget: true,
  });

  const groups = new Map<
    string,
    { locality: string; count: number; totalRent: number; totalTransport: number; totalTrueCost: number; totalCommuteMin: number; totalScore: number }
  >();

  for (const item of result.items) {
    const loc = item.property.locality;
    const cur = groups.get(loc) ?? {
      locality: loc,
      count: 0,
      totalRent: 0,
      totalTransport: 0,
      totalTrueCost: 0,
      totalCommuteMin: 0,
      totalScore: 0,
    };
    cur.count += 1;
    cur.totalRent += item.property.rent;
    cur.totalTransport += item.cost.monthlyTransportCost;
    cur.totalTrueCost += item.cost.trueMonthlyCost;
    cur.totalCommuteMin += item.cost.oneWayDurationMinutes;
    cur.totalScore += item.score.totalScore;
    groups.set(loc, cur);
  }

  const areas = [...groups.values()]
    .map((g) => ({
      locality: g.locality,
      listingCount: g.count,
      avgRent: Math.round(g.totalRent / g.count),
      avgTransportCost: Math.round(g.totalTransport / g.count),
      avgTrueMonthlyCost: Math.round(g.totalTrueCost / g.count),
      avgCommuteMinutes: Math.round(g.totalCommuteMin / g.count),
      avgValueScore: Math.round(g.totalScore / g.count),
    }))
    .sort((a, b) => b.avgValueScore - a.avgValueScore);

  const scatter = result.items.map((item) => ({
    id: item.property._id,
    title: item.property.title,
    locality: item.property.locality,
    rent: item.property.rent,
    trueMonthlyCost: item.cost.trueMonthlyCost,
    transportCost: item.cost.monthlyTransportCost,
    commuteMinutes: item.cost.oneWayDurationMinutes,
    bhk: item.property.bhk,
  }));

  return NextResponse.json(
    {
      anchor: result.anchor,
      mode: result.mode,
      routeMode: result.routeMode,
      dataSource: result.dataSource,
      areas,
      scatter,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=45, stale-while-revalidate=180",
      },
    }
  );
}
