import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { User } from "@/models/User";
import { isValidObjectId } from "@/lib/utils";

export async function POST(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  await connectDB();
  const user = await User.findById(auth.session.sub);
  if (!user) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  // Immediately revoke chat access so demo/viva can verify re-locking behavior
  const cancelledSubscription = {
    plan: "free" as const,
    status: "cancelled" as const,
    startedAt: user.subscription?.startedAt ?? null,
    expiresAt: new Date(),
    lastPaymentRef: user.subscription?.lastPaymentRef,
    isDemoPayment: true,
  };
  await User.updateOne({ _id: user._id }, { $set: { subscription: cancelledSubscription } });

  return NextResponse.json({
    message: "Subscription cancelled. Renter ↔ Owner chat is now locked again.",
    subscription: cancelledSubscription,
    hasActiveSubscription: false,
  });
}
