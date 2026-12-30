import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { SavedProperty } from "@/models/SavedProperty";
import { Property } from "@/models/Property";
import { User } from "@/models/User";
import { hasActivePaidSubscription } from "@/lib/subscription/plans";
import { serializePropertyDoc } from "@/lib/db/property-service";
import { isValidObjectId } from "@/lib/utils";

const toggleSaveSchema = z.object({
  propertyId: z.string().min(1).max(60),
});

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;
  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({ items: [], savedIds: [] });
  }

  await connectDB();
  const saved = await SavedProperty.find({ userId: auth.session.sub }).sort({ createdAt: -1 }).lean();
  const propIds = saved.map((s) => s.propertyId);
  const props = await Property.find({ _id: { $in: propIds }, status: "approved" }).lean();
  const propMap = new Map(props.map((p) => [String(p._id), serializePropertyDoc(p)]));

  const items = propIds.map((id) => propMap.get(String(id))).filter(Boolean);
  return NextResponse.json({
    items,
    savedIds: items.map((p) => p!._id),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;
  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({ error: "MongoDB Atlas is required to save properties." }, { status: 503 });
  }

  const body = await request.json();
  const parsed = toggleSaveSchema.safeParse(body);
  if (!parsed.success || !isValidObjectId(parsed.data.propertyId)) {
    return NextResponse.json({ error: "Invalid property ID." }, { status: 400 });
  }

  await connectDB();
  const existing = await SavedProperty.findOne({
    userId: auth.session.sub,
    propertyId: parsed.data.propertyId,
  });

  if (existing) {
    await SavedProperty.deleteOne({ _id: existing._id });
    await Property.updateOne({ _id: parsed.data.propertyId, savesCount: { $gt: 0 } }, { $inc: { savesCount: -1 } });
    return NextResponse.json({ saved: false, propertyId: parsed.data.propertyId });
  }

  // Enforce Free plan saved-home limit (3 homes)
  const [userDoc, currentCount] = await Promise.all([
    User.findById(auth.session.sub).select("subscription role").lean(),
    SavedProperty.countDocuments({ userId: auth.session.sub }),
  ]);
  if (
    userDoc?.role !== "admin" &&
    !hasActivePaidSubscription(userDoc?.subscription) &&
    currentCount >= 3
  ) {
    return NextResponse.json(
      {
        error: "Free Explorer allows saving up to 3 homes. Upgrade to TrueStay Plus for unlimited saves.",
        code: "SUBSCRIPTION_REQUIRED",
        upgradeUrl: "/pricing",
      },
      { status: 403 }
    );
  }

  await SavedProperty.create({ userId: auth.session.sub, propertyId: parsed.data.propertyId });
  await Property.updateOne({ _id: parsed.data.propertyId }, { $inc: { savesCount: 1 } });
  return NextResponse.json({ saved: true, propertyId: parsed.data.propertyId });
}
