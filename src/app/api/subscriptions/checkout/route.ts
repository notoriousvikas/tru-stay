import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { requireApiAuth } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { checkoutSchema } from "@/schemas/chat";
import { User } from "@/models/User";
import { SubscriptionOrder } from "@/models/SubscriptionOrder";
import { getPlanAmountINR, getPlanById } from "@/lib/subscription/plans";
import { isValidObjectId } from "@/lib/utils";
import { recordApiEvent } from "@/lib/telemetry";

export async function POST(request: Request) {
  const started = Date.now();
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({ error: "MongoDB Atlas is required for subscriptions." }, { status: 503 });
  }

  const body = await request.json();
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid subscription selection.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  await connectDB();
  const user = await User.findById(auth.session.sub);
  if (!user || !user.isActive) {
    return NextResponse.json({ error: "Account not found or inactive." }, { status: 404 });
  }

  const planDef = getPlanById(parsed.data.plan);
  if (planDef.audience === "owner" && user.role === "renter") {
    return NextResponse.json(
      { error: "Owner Connect is for Property Owner accounts. Please choose TrueStay Plus or Pro." },
      { status: 400 }
    );
  }
  if (planDef.audience === "renter" && user.role === "owner") {
    return NextResponse.json(
      { error: "Please select the Owner Connect plan for Property Owner accounts." },
      { status: 400 }
    );
  }

  const amountINR = getPlanAmountINR(parsed.data.plan, parsed.data.billingCycle);
  const now = new Date();
  const durationDays = parsed.data.billingCycle === "yearly" ? 365 : 30;
  const expiresAt = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
  const paymentRef = `DEMO-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;

  // Simulated/demo payment order recorded honestly in MongoDB (no real card charged)
  const order = await SubscriptionOrder.create({
    userId: user._id,
    userEmail: user.email,
    userRole: user.role,
    plan: parsed.data.plan,
    billingCycle: parsed.data.billingCycle,
    amountINR,
    paymentMethod: parsed.data.paymentMethod,
    paymentRef,
    status: "paid_demo",
    startedAt: now,
    expiresAt,
  });

  const nextSubscription = {
    plan: parsed.data.plan,
    status: "active" as const,
    billingCycle: parsed.data.billingCycle,
    startedAt: now,
    expiresAt,
    lastPaymentRef: paymentRef,
    isDemoPayment: true,
  };

  // Persist atomically via $set so subscription updates are always written to MongoDB
  await User.updateOne({ _id: user._id }, { $set: { subscription: nextSubscription } });
  const fresh = await User.findById(user._id).select("subscription").lean();
  const persistedSub = fresh?.subscription ?? nextSubscription;

  recordApiEvent({
    route: "/api/subscriptions/checkout",
    method: "POST",
    statusCode: 201,
    durationMs: Date.now() - started,
    service: "api",
  });

  return NextResponse.json(
    {
      message: `${planDef.name} activated (Simulated Demo Payment — no real money charged).`,
      subscription: persistedSub,
      hasActiveSubscription: true,
      order: {
        id: String(order._id),
        plan: order.plan,
        billingCycle: order.billingCycle,
        amountINR: order.amountINR,
        paymentRef: order.paymentRef,
        status: order.status,
        expiresAt: order.expiresAt,
      },
    },
    { status: 201 }
  );
}
