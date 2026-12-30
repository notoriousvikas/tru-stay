import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { Property } from "@/models/Property";
import { serializePropertyDoc } from "@/lib/db/property-service";
import { propertyInputSchema } from "@/schemas/property";
import { isValidObjectId } from "@/lib/utils";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["owner", "admin"]);
  if (!auth.ok) return auth.response;

  if (!hasMongoUri()) {
    return NextResponse.json({ error: "MongoDB Atlas is not configured yet." }, { status: 503 });
  }

  await connectDB();
  const filter =
    auth.session.role === "admin"
      ? {}
      : isValidObjectId(auth.session.sub)
        ? { ownerId: auth.session.sub }
        : { ownerId: null };

  const docs = await Property.find(filter).sort({ updatedAt: -1 }).lean();
  const items = docs.map((d) => serializePropertyDoc(d));

  const totals = {
    total: items.length,
    approved: items.filter((i) => i.status === "approved").length,
    pending: items.filter((i) => i.status === "pending").length,
    draft: items.filter((i) => i.status === "draft").length,
    rejected: items.filter((i) => i.status === "rejected").length,
    archived: items.filter((i) => i.status === "archived").length,
    totalViews: items.reduce((s, i) => s + i.viewsCount, 0),
    totalSaves: items.reduce((s, i) => s + i.savesCount, 0),
  };

  return NextResponse.json({ items, totals });
}

export async function POST(request: Request) {
  const auth = await requireApiRole(request, ["owner", "admin"]);
  if (!auth.ok) return auth.response;

  if (!hasMongoUri()) {
    return NextResponse.json({ error: "MongoDB Atlas is required to create listings." }, { status: 503 });
  }

  const body = await request.json();
  const parsed = propertyInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  await connectDB();
  // Owners can ONLY create draft or pending submissions; never self-approve!
  const initialStatus = parsed.data.submitForReview ? "pending" : "draft";

  const created = await Property.create({
    ownerId: auth.session.sub,
    ownerName: auth.session.name,
    title: parsed.data.title,
    description: parsed.data.description,
    address: parsed.data.address,
    locality: parsed.data.locality,
    location: {
      type: "Point",
      coordinates: [parsed.data.coordinates.lng, parsed.data.coordinates.lat],
    },
    bhk: parsed.data.bhk,
    areaSqFt: parsed.data.areaSqFt,
    rent: parsed.data.rent,
    maintenance: parsed.data.maintenance,
    parkingFee: parsed.data.parkingFee,
    deposit: parsed.data.deposit,
    furnishing: parsed.data.furnishing,
    amenities: parsed.data.amenities,
    images: parsed.data.images,
    status: initialStatus,
    availableFrom: parsed.data.availableFrom || "Immediate",
    isDemoData: false,
  });

  return NextResponse.json(
    { property: serializePropertyDoc(created.toObject() as unknown as Record<string, unknown>) },
    { status: 201 }
  );
}
