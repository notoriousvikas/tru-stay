import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { User } from "@/models/User";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["admin"]);
  if (!auth.ok) return auth.response;
  if (!hasMongoUri()) {
    return NextResponse.json({ error: "MongoDB Atlas is not configured." }, { status: 503 });
  }

  await connectDB();
  const users = await User.find()
    .select("name email role isActive isDemoAccount createdAt")
    .sort({ createdAt: -1 })
    .limit(150)
    .lean();

  return NextResponse.json({
    users: users.map((u) => ({
      id: String(u._id),
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      isDemoAccount: u.isDemoAccount,
      createdAt: u.createdAt,
    })),
  });
}
