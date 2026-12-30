import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri, isDemoMode } from "@/lib/env";
import { User } from "@/models/User";
import { attachSessionCookie, isSameOriginMutation } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { recordApiEvent } from "@/lib/telemetry";

const demoLoginSchema = z.object({
  role: z.enum(["renter", "owner", "admin"]),
});

const DEMO_EMAILS: Record<"renter" | "owner" | "admin", string> = {
  renter: (process.env.SEED_RENTER_EMAIL || "renter@truestay.demo").toLowerCase(),
  owner: (process.env.SEED_OWNER_EMAIL || "owner@truestay.demo").toLowerCase(),
  admin: (process.env.SEED_ADMIN_EMAIL || "admin@truestay.demo").toLowerCase(),
};

export async function POST(request: Request) {
  const started = Date.now();
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const demoLoginAllowed =
    process.env.NODE_ENV !== "production"
      ? isDemoMode()
      : process.env.DEMO_MODE === "true" || process.env.ENABLE_DEMO_LOGIN === "true";

  if (!demoLoginAllowed) {
    return NextResponse.json(
      { error: "Quick demo login is disabled in production unless DEMO_MODE=true or ENABLE_DEMO_LOGIN=true." },
      { status: 403 }
    );
  }

  const rl = checkRateLimit(`demo-login:${getClientIp(request)}`, 30, 60_000 * 5);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many demo login attempts. Please wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  if (!hasMongoUri()) {
    return NextResponse.json(
      { error: "MongoDB Atlas is not configured. Set MONGODB_URI in .env.local and run `npm run seed`." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = demoLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid demo role." }, { status: 400 });
  }

  const targetRole = parsed.data.role;
  const targetEmail = DEMO_EMAILS[targetRole];

  await connectDB();
  let user = await User.findOne({ email: targetEmail, role: targetRole }).lean();
  if (!user) {
    user = await User.findOne({ role: targetRole, isDemoAccount: true }).lean();
  }

  if (!user) {
    return NextResponse.json(
      { error: `Demo ${targetRole} account not found. Please run \`npm run seed\`.` },
      { status: 404 }
    );
  }

  if (!user.isActive) {
    return NextResponse.json({ error: "This demo account is currently deactivated." }, { status: 403 });
  }

  const response = NextResponse.json({
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      preferences: user.preferences,
    },
  });

  await attachSessionCookie(response, {
    sub: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role,
  });

  recordApiEvent({
    route: "/api/auth/demo-login",
    method: "POST",
    statusCode: 200,
    durationMs: Date.now() - started,
    service: "auth",
  });

  return response;
}
