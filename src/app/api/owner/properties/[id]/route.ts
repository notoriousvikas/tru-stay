import { NextResponse } from "next/server";
import { canEditListing, requireApiRole } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { Property } from "@/models/Property";
import { serializePropertyDoc, invalidatePropertyCache } from "@/lib/db/property-service";
import { propertyUpdateSchema } from "@/schemas/property";
import { isValidObjectId } from "@/lib/utils";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(request, ["owner", "admin"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!hasMongoUri() || !isValidObjectId(id)) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  await connectDB();
  const doc = await Property.findById(id).lean();
  if (!doc) return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  if (!canEditListing(auth.session, String(doc.ownerId))) {
    return NextResponse.json({ error: "You do not have permission to view this listing." }, { status: 403 });
  }
  return NextResponse.json({ property: serializePropertyDoc(doc) });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(request, ["owner", "admin"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!hasMongoUri() || !isValidObjectId(id)) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  await connectDB();
  const doc = await Property.findById(id);
  if (!doc) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

  // Strict server-side ownership enforcement
  if (!canEditListing(auth.session, String(doc.ownerId))) {
    return NextResponse.json({ error: "Owners cannot edit another owner's listings." }, { status: 403 });
  }

  const body = await request.json();
  const parsed = propertyUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (data.title !== undefined) doc.title = data.title;
  if (data.description !== undefined) doc.description = data.description;
  if (data.address !== undefined) doc.address = data.address;
  if (data.locality !== undefined) doc.locality = data.locality;
  if (data.coordinates !== undefined) {
    doc.location = { type: "Point", coordinates: [data.coordinates.lng, data.coordinates.lat] };
  }
  if (data.bhk !== undefined) doc.bhk = data.bhk;
  if (data.areaSqFt !== undefined) doc.areaSqFt = data.areaSqFt;
  if (data.rent !== undefined) doc.rent = data.rent;
  if (data.maintenance !== undefined) doc.maintenance = data.maintenance;
  if (data.parkingFee !== undefined) doc.parkingFee = data.parkingFee;
  if (data.deposit !== undefined) doc.deposit = data.deposit;
  if (data.furnishing !== undefined) doc.furnishing = data.furnishing;
  if (data.amenities !== undefined) doc.amenities = data.amenities;
  if (data.images !== undefined) doc.images = data.images;
  if (data.availableFrom !== undefined) doc.availableFrom = data.availableFrom;

  // Owners cannot approve their own listings — resubmitting moves status to "pending"
  if (data.action === "submit_for_review") {
    doc.status = "pending";
    doc.rejectionReason = undefined;
  } else if (data.action === "archive") {
    doc.status = "archived";
  } else if (data.action === "save_draft") {
    doc.status = "draft";
  } else if (doc.status === "approved" && auth.session.role === "owner") {
    // Editing an approved listing requires admin re-approval
    doc.status = "pending";
  }

  await doc.save();
  invalidatePropertyCache();
  return NextResponse.json({
    property: serializePropertyDoc(doc.toObject() as unknown as Record<string, unknown>),
  });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(request, ["owner", "admin"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!hasMongoUri() || !isValidObjectId(id)) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  await connectDB();
  const doc = await Property.findById(id);
  if (!doc) return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  if (!canEditListing(auth.session, String(doc.ownerId))) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  doc.status = "archived";
  await doc.save();
  invalidatePropertyCache();
  return NextResponse.json({ ok: true, status: "archived" });
}
