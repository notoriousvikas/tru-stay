import { NextResponse } from "next/server";
import { publicRegisterSchema } from "@/schemas/auth";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { User } from "@/models/User";
import { hashPassword } from "@/lib/auth/password";
import { attachSessionCookie, isSameOriginMutation } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { recordApiEvent } from "@/lib/telemetry";

export async function POST(request: Request) {
  const started = Date.now();
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const rl = checkRateLimit(`register:${getClientIp(request)}`, 10, 60_000 * 10);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many registration attempts. Try again later." }, { status: 429 });
  }

  if (!hasMongoUri()) {
    return NextResponse.json(
      { error: "MongoDB Atlas is not configured yet. Set MONGODB_URI in .env.local to register accounts." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = publicRegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    await connectDB();
    const existing = await User.findOne({ email: parsed.data.email }).lean();
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    // Strict server-side guarantee: public registration never creates admin accounts
    const safeRole = parsed.data.role === "owner" ? "owner" : "renter";
    const user = await User.create({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      role: safeRole,
      phone: parsed.data.phone,
      isActive: true,
      isDemoAccount: false,
    });

    const response = NextResponse.json(
      {
        user: {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
        },
      },
      { status: 201 }
    );
    await attachSessionCookie(response, {
      sub: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
    });
    recordApiEvent({ route: "/api/auth/register", method: "POST", statusCode: 201, durationMs: Date.now() - started, service: "auth" });
    return response;
  } catch (err) {
    recordApiEvent({
      route: "/api/auth/register",
      method: "POST",
      statusCode: 500,
      durationMs: Date.now() - started,
      service: "auth",
      errorMessage: err instanceof Error ? err.message : "Registration error",
    });
    return NextResponse.json({ error: "Unable to complete registration." }, { status: 500 });
  }
}
