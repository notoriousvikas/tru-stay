import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth/session";
import { tryConnectDB } from "@/lib/db/mongoose";
import { User } from "@/models/User";
import { SubscriptionOrder } from "@/models/SubscriptionOrder";
import { hasActivePaidSubscription, SUBSCRIPTION_PLANS } from "@/lib/subscription/plans";
import { isValidObjectId } from "@/lib/utils";

export async function GET(request: Request) {
  const session = await getSessionFromRequest(request);
  if (!session || !isValidObjectId(session.sub) || !(await tryConnectDB())) {
    return NextResponse.json({
      plans: SUBSCRIPTION_PLANS,
      subscription: { plan: "free", status: "inactive" },
      hasActiveSubscription: false,
      orders: [],
    });
  }

  const [user, orders] = await Promise.all([
    User.findById(session.sub).select("subscription role").lean(),
    SubscriptionOrder.find({ userId: session.sub }).sort({ createdAt: -1 }).limit(15).lean(),
  ]);

  const subscription = user?.subscription ?? { plan: "free", status: "inactive" };
  return NextResponse.json({
    plans: SUBSCRIPTION_PLANS,
    subscription,
    hasActiveSubscription: hasActivePaidSubscription(subscription),
    orders: orders.map((o) => ({
      id: String(o._id),
      plan: o.plan,
      billingCycle: o.billingCycle,
      amountINR: o.amountINR,
      paymentMethod: o.paymentMethod,
      paymentRef: o.paymentRef,
      status: o.status,
      startedAt: o.startedAt,
      expiresAt: o.expiresAt,
      createdAt: o.createdAt,
    })),
  });
}
