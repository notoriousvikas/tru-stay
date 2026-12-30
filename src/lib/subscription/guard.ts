import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { User, type IUserSubscription } from "@/models/User";
import { isValidObjectId } from "@/lib/utils";
import { hasActivePaidSubscription } from "./plans";
import type { SessionPayload } from "@/lib/auth/jwt";

export interface SubscriptionCheckResult {
  ok: true;
  subscription: IUserSubscription;
  userName: string;
}

export async function requireActiveSubscription(
  session: SessionPayload
): Promise<SubscriptionCheckResult | { ok: false; response: NextResponse }> {
  if (!hasMongoUri() || !isValidObjectId(session.sub)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Database unavailable to verify subscription status." },
        { status: 503 }
      ),
    };
  }

  await connectDB();
  const user = await User.findById(session.sub).select("name role isActive subscription").lean();
  if (!user || !user.isActive) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Account not active." }, { status: 403 }),
    };
  }

  const sub: IUserSubscription = user.subscription ?? { plan: "free", status: "inactive" };
  if (!hasActivePaidSubscription(sub)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            user.role === "owner"
              ? "An active Owner Connect subscription is required to open and reply to renter chats."
              : "An active TrueStay Plus or Pro subscription is required to unlock Renter ↔ Owner chat.",
          code: "SUBSCRIPTION_REQUIRED",
          upgradeUrl: "/pricing",
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true, subscription: sub, userName: user.name };
}
