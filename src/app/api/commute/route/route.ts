import { NextResponse } from "next/server";
import { z } from "zod";
import { anchorSchema } from "@/schemas/search";
import { transportModeSchema } from "@/schemas/auth";
import { computeCommuteMatrix } from "@/lib/maps/google-maps";
import { getPropertyByIdPublic } from "@/lib/db/property-service";

const routeSchema = z.object({
  propertyId: z.string().min(1).max(60),
  anchor: anchorSchema,
  mode: transportModeSchema.default("metro"),
  departureHour: z.number().int().min(0).max(23).default(9),
});

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = routeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid route request", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { property } = await getPropertyByIdPublic(parsed.data.propertyId);
  if (!property) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }

  const map = await computeCommuteMatrix(
    [{ _id: property._id, lat: property.coordinates.lat, lng: property.coordinates.lng }],
    parsed.data.anchor,
    parsed.data.mode,
    parsed.data.departureHour
  );
  const route = map.get(property._id);
  return NextResponse.json({ route });
}
