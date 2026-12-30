import { NextResponse } from "next/server";
import { loadApprovedProperties } from "@/lib/db/property-service";
import { recordApiEvent } from "@/lib/telemetry";

export async function GET(request: Request) {
  const started = Date.now();
  try {
    const { searchParams } = new URL(request.url);
    const locality = searchParams.get("locality") || undefined;
    const query = searchParams.get("q") || undefined;
    const bhkParam = searchParams.get("bhk");
    const bhk = bhkParam
      ? bhkParam
          .split(",")
          .map((n) => parseInt(n, 10))
          .filter((n) => n >= 1 && n <= 4)
      : undefined;
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "24", 10) || 24));
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);

    const { properties, dataSource } = await loadApprovedProperties({ locality, query, bhk });
    const start = (page - 1) * limit;
    const items = properties.slice(start, start + limit);

    recordApiEvent({ route: "/api/properties", method: "GET", statusCode: 200, durationMs: Date.now() - started, service: "api" });
    return NextResponse.json(
      {
        items,
        total: properties.length,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(properties.length / limit)),
        dataSource,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
        },
      }
    );
  } catch (err) {
    recordApiEvent({
      route: "/api/properties",
      method: "GET",
      statusCode: 500,
      durationMs: Date.now() - started,
      service: "api",
      errorMessage: err instanceof Error ? err.message : "Failed to list properties",
    });
    return NextResponse.json({ error: "Unable to load properties." }, { status: 500 });
  }
}
