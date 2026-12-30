import { NextResponse } from "next/server";
import { propertySearchSchema } from "@/schemas/search";
import { searchAndRankProperties } from "@/lib/db/property-service";
import { getSessionFromRequest } from "@/lib/auth/session";
import { tryConnectDB } from "@/lib/db/mongoose";
import { SearchHistory } from "@/models/SearchHistory";
import { isValidObjectId } from "@/lib/utils";
import { recordApiEvent } from "@/lib/telemetry";

export async function POST(request: Request) {
  const started = Date.now();
  try {
    const body = await request.json();
    const parsed = propertySearchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid search filters", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const result = await searchAndRankProperties(parsed.data);

    // Record search history for signed-in renter when explicitly requested
    if (parsed.data.recordHistory) {
      const session = await getSessionFromRequest(request);
      if (session && isValidObjectId(session.sub)) {
        const dbOk = await tryConnectDB();
        if (dbOk) {
          await SearchHistory.create({
            userId: session.sub,
            query: parsed.data.query || result.anchor.label,
            filters: {
              locality: parsed.data.locality,
              maxBudget: parsed.data.maxBudget,
              bhk: parsed.data.bhk,
              mode: parsed.data.mode,
              maxCommuteMinutes: parsed.data.maxCommuteMinutes,
            },
            resultCount: result.eligibleCount,
          }).catch(() => {});
        }
      }
    }

    recordApiEvent({
      route: "/api/properties/search",
      method: "POST",
      statusCode: 200,
      durationMs: Date.now() - started,
      service: "api",
    });

    return NextResponse.json(result);
  } catch (err) {
    recordApiEvent({
      route: "/api/properties/search",
      method: "POST",
      statusCode: 500,
      durationMs: Date.now() - started,
      service: "api",
      errorMessage: err instanceof Error ? err.message : "Search failed",
    });
    return NextResponse.json({ error: "Unable to complete property search." }, { status: 500 });
  }
}
