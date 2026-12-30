import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { User } from "@/models/User";
import { preferencesSchema } from "@/schemas/auth";
import { isValidObjectId } from "@/lib/utils";

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;
  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({ preferences: {} });
  }

  await connectDB();
  const user = await User.findById(auth.session.sub).select("preferences").lean();
  return NextResponse.json({ preferences: user?.preferences ?? {} });
}

export async function PUT(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;
  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({ error: "MongoDB Atlas is required to save preferences." }, { status: 503 });
  }

  const body = await request.json();
  const parsed = preferencesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid preferences", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  await connectDB();
  const setFields: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(parsed.data)) {
    if (v !== undefined) setFields[`preferences.${k}`] = v;
  }

  const updated = await User.findByIdAndUpdate(auth.session.sub, { $set: setFields }, { new: true })
    .select("preferences")
    .lean();

  return NextResponse.json({ preferences: updated?.preferences ?? {} });
}
