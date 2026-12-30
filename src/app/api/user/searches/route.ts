import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { SavedSearch } from "@/models/SavedSearch";
import { saveSearchSchema } from "@/schemas/search";
import { isValidObjectId } from "@/lib/utils";

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;
  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({ items: [] });
  }

  await connectDB();
  const docs = await SavedSearch.find({ userId: auth.session.sub }).sort({ createdAt: -1 }).limit(30).lean();
  return NextResponse.json({
    items: docs.map((d) => ({
      id: String(d._id),
      name: d.name,
      anchor: d.anchor,
      mode: d.mode,
      filters: d.filters,
      assumptions: d.assumptions,
      createdAt: d.createdAt,
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;
  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({ error: "MongoDB Atlas is required to save searches." }, { status: 503 });
  }

  const body = await request.json();
  const parsed = saveSearchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid saved search payload", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  await connectDB();
  const created = await SavedSearch.create({
    userId: auth.session.sub,
    ...parsed.data,
  });

  return NextResponse.json(
    {
      item: {
        id: String(created._id),
        name: created.name,
        anchor: created.anchor,
        mode: created.mode,
        filters: created.filters,
        assumptions: created.assumptions,
        createdAt: created.createdAt,
      },
    },
    { status: 201 }
  );
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;
  if (!hasMongoUri()) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id || !isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid search ID." }, { status: 400 });
  }
  await connectDB();
  await SavedSearch.deleteOne({ _id: id, userId: auth.session.sub });
  return NextResponse.json({ ok: true });
}
