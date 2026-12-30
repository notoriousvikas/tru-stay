import { NextResponse } from "next/server";
import { z } from "zod";
import { anchorSchema } from "@/schemas/search";
import { transportModeSchema } from "@/schemas/auth";
import { computeCommuteMatrix } from "@/lib/maps/google-maps";
import { getPropertiesByIds } from "@/lib/db/property-service";

const matrixSchema = z.object({
  propertyIds: z.array(z.string().min(1).max(60)).min(1).max(50),
  anchor: anchorSchema,
  mode: transportModeSchema.default("metro"),
  departureHour: z.number().int().min(0).max(23).default(9),
});

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = matrixSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid commute matrix request", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const properties = await getPropertiesByIds(parsed.data.propertyIds);
  const map = await computeCommuteMatrix(
    properties.map((p) => ({ _id: p._id, lat: p.coordinates.lat, lng: p.coordinates.lng })),
    parsed.data.anchor,
    parsed.data.mode,
    parsed.data.departureHour
  );

  return NextResponse.json({
    anchor: parsed.data.anchor,
    mode: parsed.data.mode,
    routes: [...map.values()],
  });
}
