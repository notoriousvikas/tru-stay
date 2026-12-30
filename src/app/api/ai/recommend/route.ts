import { NextResponse } from "next/server";
import { z } from "zod";
import { BENGALURU_ANCHORS } from "@/lib/constants";
import { getPropertyByIdPublic, searchAndRankProperties } from "@/lib/db/property-service";
import { computeCommuteMatrix } from "@/lib/maps/google-maps";
import { calculateTrueMonthlyCost } from "@/lib/cost/engine";
import { computeValueScore } from "@/lib/ranking/score";
import { runRecommendationAgent } from "@/lib/ai/agents/recommendation-agent";
import { transportModeSchema } from "@/schemas/auth";
import { getSessionFromRequest } from "@/lib/auth/session";
import { tryConnectDB } from "@/lib/db/mongoose";
import { User } from "@/models/User";
import { isValidObjectId } from "@/lib/utils";

const recommendSchema = z.object({
  propertyId: z.string().optional(),
  anchorPlaceId: z.string().optional(),
  mode: transportModeSchema.optional(),
  commutingDaysPerMonth: z.number().int().min(1).max(31).optional(),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const parsed = recommendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const preset =
    BENGALURU_ANCHORS.find((a) => a.placeId === parsed.data.anchorPlaceId) ?? BENGALURU_ANCHORS[0]!;
  let anchor = { placeId: preset.placeId, label: preset.label, lat: preset.lat, lng: preset.lng };
  let mode = parsed.data.mode ?? "metro";
  let maxBudget: number | undefined;
  let maxCommuteMinutes: number | undefined;

  const session = await getSessionFromRequest(request);
  if (session && isValidObjectId(session.sub) && (await tryConnectDB())) {
    const user = await User.findById(session.sub).select("preferences").lean();
    if (user?.preferences) {
      if (!parsed.data.anchorPlaceId && user.preferences.anchor?.lat) {
        anchor = user.preferences.anchor;
      }
      if (!parsed.data.mode && user.preferences.transportMode) {
        mode = user.preferences.transportMode;
      }
      maxBudget = user.preferences.maxTrueMonthlyBudget;
      maxCommuteMinutes = user.preferences.maxCommuteMinutes;
    }
  }

  // Single-property grounded AI explanation
  if (parsed.data.propertyId) {
    const { property } = await getPropertyByIdPublic(parsed.data.propertyId);
    if (!property) return NextResponse.json({ error: "Property not found." }, { status: 404 });

    const commuteMap = await computeCommuteMatrix(
      [{ _id: property._id, lat: property.coordinates.lat, lng: property.coordinates.lng }],
      anchor,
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
      isRouteEstimated: commute.isEstimated,
      assumptions: { commutingDaysPerMonth: parsed.data.commutingDaysPerMonth ?? 22 },
      calculatedAt: commute.calculatedAt,
    });
    const score = computeValueScore(property, cost, { maxBudget, maxCommuteMinutes });
    const rec = await runRecommendationAgent(
      `Explain whether ${property.title} is good value based only on its verified listing and commute costs.`,
      [{ property, commute, cost, score }],
      mode,
      anchor.label
    );
    return NextResponse.json({ recommendation: rec, cost, commute, score });
  }

  // Personalized top recommendations
  const searchRes = await searchAndRankProperties({
    anchor,
    mode,
    maxBudget,
    maxCommuteMinutes,
    limit: 6,
    includeOverBudget: false,
  });

  const rec = await runRecommendationAgent(
    "Summarize the best-value homes for my saved preferences.",
    searchRes.items,
    mode,
    anchor.label
  );

  return NextResponse.json({
    anchor,
    mode,
    items: searchRes.items,
    recommendation: rec,
  });
}
