import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth/session";
import { tryConnectDB } from "@/lib/db/mongoose";
import { User } from "@/models/User";
import { isValidObjectId } from "@/lib/utils";
import { profileUpdateSchema } from "@/schemas/auth";
import { hasActivePaidSubscription } from "@/lib/subscription/plans";

export async function GET(request: Request) {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ user: null }, { status: 200 });
  }

  const ok = await tryConnectDB();
  if (ok && isValidObjectId(session.sub)) {
    const user = await User.findById(session.sub)
      .select("name email role phone isActive subscription preferences recentlyViewedPropertyIds createdAt")
      .lean();
    if (!user || !user.isActive) {
      return NextResponse.json({ user: null }, { status: 200 });
    }
    const subscription = user.subscription ?? { plan: "free", status: "inactive" };
    return NextResponse.json({
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        subscription,
        hasActiveSubscription: hasActivePaidSubscription(subscription),
        preferences: user.preferences ?? {},
        recentlyViewedPropertyIds: user.recentlyViewedPropertyIds ?? [],
        createdAt: user.createdAt,
      },
    });
  }

  return NextResponse.json({
    user: {
      id: session.sub,
      name: session.name,
      email: session.email,
      role: session.role,
      subscription: { plan: "free", status: "inactive" },
      hasActiveSubscription: false,
      preferences: {},
    },
  });
}

export async function PATCH(request: Request) {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const ok = await tryConnectDB();
  if (!ok || !isValidObjectId(session.sub)) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const body = await request.json();
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.name) updates.name = parsed.data.name;
  if (parsed.data.phone !== undefined) updates.phone = parsed.data.phone;
  if (parsed.data.preferences) {
    for (const [k, v] of Object.entries(parsed.data.preferences)) {
      if (v !== undefined) updates[`preferences.${k}`] = v;
    }
  }

  const updated = await User.findByIdAndUpdate(session.sub, { $set: updates }, { new: true })
    .select("name email role phone preferences")
    .lean();

  if (!updated) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  return NextResponse.json({
    user: {
      id: String(updated._id),
      name: updated.name,
      email: updated.email,
      role: updated.role,
      phone: updated.phone,
      preferences: updated.preferences,
    },
  });
}
