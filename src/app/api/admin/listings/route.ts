import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { Property } from "@/models/Property";
import { serializePropertyDoc } from "@/lib/db/property-service";
import { escapeRegex } from "@/lib/utils";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["admin"]);
  if (!auth.ok) return auth.response;
  if (!hasMongoUri()) {
    return NextResponse.json({ error: "MongoDB Atlas is not configured." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const q = searchParams.get("q");

  const filter: Record<string, unknown> = {};
  if (status && ["draft", "pending", "approved", "rejected", "archived"].includes(status)) {
    filter.status = status;
  }
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ title: rx }, { locality: rx }, { ownerName: rx }];
  }

  await connectDB();
  const docs = await Property.find(filter).sort({ status: 1, updatedAt: -1 }).limit(120).lean();
  // Put pending items first for reviewer convenience
  const items = docs
    .map((d) => serializePropertyDoc(d))
    .sort((a, b) => {
      if (a.status === "pending" && b.status !== "pending") return -1;
      if (b.status === "pending" && a.status !== "pending") return 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  return NextResponse.json({ items });
}
