import { NextResponse } from "next/server";
import { loginSchema } from "@/schemas/auth";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { User } from "@/models/User";
import { verifyPassword } from "@/lib/auth/password";
import { attachSessionCookie, isSameOriginMutation } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { recordApiEvent } from "@/lib/telemetry";

export async function POST(request: Request) {
  const started = Date.now();
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const rl = checkRateLimit(`login:${getClientIp(request)}`, 12, 60_000 * 5);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Please wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  if (!hasMongoUri()) {
    return NextResponse.json(
      { error: "MongoDB Atlas is not configured. Set MONGODB_URI in .env.local and run `npm run seed`." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter a valid email and password.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    await connectDB();
    const user = await User.findOne({ email: parsed.data.email }).select("+passwordHash");
    if (!user) {
      recordApiEvent({ route: "/api/auth/login", method: "POST", statusCode: 401, durationMs: Date.now() - started, service: "auth" });
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json({ error: "This account has been deactivated by an administrator." }, { status: 403 });
    }

    const match = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!match) {
      recordApiEvent({ route: "/api/auth/login", method: "POST", statusCode: 401, durationMs: Date.now() - started, service: "auth" });
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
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
    recordApiEvent({ route: "/api/auth/login", method: "POST", statusCode: 200, durationMs: Date.now() - started, service: "auth" });
    return response;
  } catch (err) {
    recordApiEvent({
      route: "/api/auth/login",
      method: "POST",
      statusCode: 500,
      durationMs: Date.now() - started,
      service: "auth",
      errorMessage: err instanceof Error ? err.message : "Login error",
    });
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
