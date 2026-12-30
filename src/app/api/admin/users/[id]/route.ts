import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { User } from "@/models/User";
import { adminUserActionSchema } from "@/schemas/ai";
import { isValidObjectId } from "@/lib/utils";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(request, ["admin"]);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!hasMongoUri() || !isValidObjectId(id)) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }
  if (id === auth.session.sub) {
    return NextResponse.json({ error: "Admins cannot deactivate their own account." }, { status: 400 });
  }

  const body = await request.json();
  const parsed = adminUserActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  await connectDB();
  const updated = await User.findByIdAndUpdate(id, { $set: { isActive: parsed.data.isActive } }, { new: true })
    .select("name email role isActive")
    .lean();

  if (!updated) return NextResponse.json({ error: "User not found." }, { status: 404 });
  return NextResponse.json({ user: { id: String(updated._id), ...updated } });
}
