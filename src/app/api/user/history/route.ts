import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { SearchHistory } from "@/models/SearchHistory";
import { User } from "@/models/User";
import { getPropertiesByIds } from "@/lib/db/property-service";
import { isValidObjectId } from "@/lib/utils";

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;
  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({ searches: [], recentlyViewed: [] });
  }

  await connectDB();
  const [searches, user] = await Promise.all([
    SearchHistory.find({ userId: auth.session.sub }).sort({ createdAt: -1 }).limit(20).lean(),
    User.findById(auth.session.sub).select("recentlyViewedPropertyIds").lean(),
  ]);

  const recentIds = user?.recentlyViewedPropertyIds ?? [];
  const recentlyViewed = recentIds.length > 0 ? await getPropertiesByIds(recentIds.slice(0, 6)) : [];

  return NextResponse.json({
    searches: searches.map((s) => ({
      id: String(s._id),
      query: s.query,
      filters: s.filters,
      resultCount: s.resultCount,
      createdAt: s.createdAt,
    })),
    recentlyViewed,
  });
}
