import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { Property } from "@/models/Property";
import { adminReviewSchema } from "@/schemas/property";
import { serializePropertyDoc, invalidatePropertyCache } from "@/lib/db/property-service";
import { isValidObjectId } from "@/lib/utils";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(request, ["admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!hasMongoUri() || !isValidObjectId(id)) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  const body = await request.json();
  const parsed = adminReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review payload", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  if (parsed.data.decision === "rejected" && (!parsed.data.rejectionReason || parsed.data.rejectionReason.length < 5)) {
    return NextResponse.json(
      { error: "Please provide a clear rejection reason (minimum 5 characters)." },
      { status: 400 }
    );
  }

  await connectDB();
  const doc = await Property.findById(id);
  if (!doc) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

  doc.status = parsed.data.decision;
  doc.rejectionReason = parsed.data.decision === "rejected" ? parsed.data.rejectionReason : undefined;
  doc.reviewedBy = auth.session.sub as unknown as typeof doc.reviewedBy;
  doc.reviewedAt = new Date();
  await doc.save();
  invalidatePropertyCache();

  return NextResponse.json({
    property: serializePropertyDoc(doc.toObject() as unknown as Record<string, unknown>),
  });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(request, ["admin"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!hasMongoUri() || !isValidObjectId(id)) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }
  await connectDB();
  const deleted = await Property.findByIdAndDelete(id);
  if (!deleted) return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  invalidatePropertyCache();
  return NextResponse.json({ ok: true });
}
