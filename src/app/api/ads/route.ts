import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { createAdSchema, getAdPackage, AD_PACKAGES } from "@/schemas/wallet-ads";
import { AdCampaign } from "@/models/AdCampaign";
import { Property } from "@/models/Property";
import { User } from "@/models/User";
import { WalletTransaction } from "@/models/WalletTransaction";
import { invalidatePropertyCache } from "@/lib/db/property-service";
import { isValidObjectId } from "@/lib/utils";
import { recordApiEvent } from "@/lib/telemetry";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["owner", "admin"]);
  if (!auth.ok) return auth.response;

  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({
      campaigns: [],
      properties: [],
      packages: AD_PACKAGES,
      walletBalanceINR: 0,
      summary: { activeCount: 0, totalImpressions: 0, totalClicks: 0, ctr: 0, totalSpend: 0 },
    });
  }

  await connectDB();
  const me = await User.findById(auth.session.sub).select("role name walletBalanceINR").lean();
  if (!me) return NextResponse.json({ error: "Account not found." }, { status: 404 });

  const now = new Date();
  // Auto-mark expired campaigns as ended
  await AdCampaign.updateMany(
    { status: "active", endsAt: { $lte: now } },
    { $set: { status: "ended" } }
  );

  const filter = me.role === "admin" ? {} : { ownerId: me._id };
  const docs = await AdCampaign.find(filter).sort({ createdAt: -1 }).limit(100).lean();

  const summary = docs.reduce(
    (acc, c) => {
      if (c.status === "active" && new Date(c.endsAt) > now) acc.activeCount += 1;
      acc.totalImpressions += Number(c.impressions || 0);
      acc.totalClicks += Number(c.clicks || 0);
      acc.totalSpend += Number(c.costINR || 0);
      return acc;
    },
    { activeCount: 0, totalImpressions: 0, totalClicks: 0, ctr: 0, totalSpend: 0 }
  );
  summary.ctr =
    summary.totalImpressions > 0
      ? Number(((summary.totalClicks / summary.totalImpressions) * 100).toFixed(1))
      : 0;

  const campaigns = docs.map((c) => ({
    id: String(c._id),
    ownerId: String(c.ownerId),
    ownerName: c.ownerName,
    propertyId: String(c.propertyId),
    propertyTitle: c.propertyTitle,
    propertyLocality: c.propertyLocality,
    propertyRent: c.propertyRent,
    propertyImage: c.propertyImage,
    headline: c.headline || "",
    packageId: c.packageId,
    packageName: c.packageName,
    durationDays: c.durationDays,
    costINR: c.costINR,
    placement: c.placement,
    status: c.status,
    impressions: Number(c.impressions || 0),
    clicks: Number(c.clicks || 0),
    startsAt: new Date(c.startsAt).toISOString(),
    endsAt: new Date(c.endsAt).toISOString(),
    createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
  }));

  const propFilter =
    me.role === "admin"
      ? { status: "approved" as const }
      : { ownerId: me._id, status: "approved" as const };
  const approvedProps = await Property.find(propFilter)
    .sort({ createdAt: -1 })
    .select("title locality rent images")
    .limit(50)
    .lean();

  const properties = approvedProps.map((p) => ({
    id: String(p._id),
    title: p.title,
    locality: p.locality,
    rent: p.rent,
    image: p.images?.[0]?.url || "/images/properties/living-modern-1.jpg",
  }));

  return NextResponse.json({
    campaigns,
    properties,
    packages: AD_PACKAGES,
    walletBalanceINR: Number(me.walletBalanceINR || 0),
    summary,
  });
}

export async function POST(request: Request) {
  const started = Date.now();
  const auth = await requireApiRole(request, ["owner", "admin"]);
  if (!auth.ok) return auth.response;

  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({ error: "MongoDB Atlas is required to run ads." }, { status: 503 });
  }

  const body = await request.json();
  const parsed = createAdSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check your ad campaign details.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  if (!isValidObjectId(parsed.data.propertyId)) {
    return NextResponse.json({ error: "Invalid property ID." }, { status: 400 });
  }

  const pkg = getAdPackage(parsed.data.packageId);
  if (!pkg) {
    return NextResponse.json({ error: "Invalid ad package." }, { status: 400 });
  }

  await connectDB();
  const property = await Property.findById(parsed.data.propertyId).lean();
  if (!property) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }
  if (property.status !== "approved") {
    return NextResponse.json(
      { error: "Only admin-approved listings can run Sponsored Ads." },
      { status: 400 }
    );
  }
  if (auth.session.role !== "admin" && String(property.ownerId) !== auth.session.sub) {
    return NextResponse.json(
      { error: "You can only promote your own listings." },
      { status: 403 }
    );
  }

  // Atomically deduct campaign cost from owner's wallet
  const ownerDoc = await User.findOneAndUpdate(
    { _id: auth.session.sub, walletBalanceINR: { $gte: pkg.costINR } },
    { $inc: { walletBalanceINR: -pkg.costINR } },
    { new: true }
  ).select("name walletBalanceINR");

  if (!ownerDoc) {
    return NextResponse.json(
      {
        error: `Insufficient wallet balance. You need ₹${pkg.costINR.toLocaleString("en-IN")} to launch ${pkg.name}. Please top up your Owner Wallet first.`,
        code: "INSUFFICIENT_WALLET",
      },
      { status: 400 }
    );
  }

  const now = new Date();
  const endsAt = new Date(now.getTime() + pkg.durationDays * 24 * 60 * 60 * 1000);

  // End any previous active ad on the exact same property so we don't duplicate
  await AdCampaign.updateMany(
    { propertyId: property._id, status: "active" },
    { $set: { status: "ended" } }
  );

  const campaign = await AdCampaign.create({
    ownerId: ownerDoc._id,
    ownerName: ownerDoc.name,
    propertyId: property._id,
    propertyTitle: property.title,
    propertyLocality: property.locality,
    propertyRent: property.rent,
    propertyImage: property.images?.[0]?.url || "/images/properties/living-modern-1.jpg",
    headline: parsed.data.headline?.trim() || "",
    packageId: pkg.id,
    packageName: pkg.name,
    durationDays: pkg.durationDays,
    costINR: pkg.costINR,
    placement: parsed.data.placement,
    status: "active",
    impressions: 0,
    clicks: 0,
    startsAt: now,
    endsAt,
  });

  const reference = `TS-AD-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  await WalletTransaction.create({
    ownerId: ownerDoc._id,
    type: "ad_spend",
    direction: "debit",
    amountINR: pkg.costINR,
    balanceAfterINR: Number(ownerDoc.walletBalanceINR || 0),
    description: `Sponsored Ad: ${property.title} (${pkg.name})`,
    reference,
    relatedAdId: campaign._id,
    isDemo: true,
  });

  // Immediately clear cached search & home queries so the Sponsored ad jumps to the top!
  invalidatePropertyCache();

  recordApiEvent({
    route: "/api/ads",
    method: "POST",
    statusCode: 201,
    durationMs: Date.now() - started,
    service: "api",
  });

  return NextResponse.json(
    {
      message: `Sponsored ad launched! "${property.title}" is now pinned at the top.`,
      walletBalanceINR: Number(ownerDoc.walletBalanceINR || 0),
      campaign: {
        id: String(campaign._id),
        propertyId: String(campaign.propertyId),
        propertyTitle: campaign.propertyTitle,
        packageName: campaign.packageName,
        status: campaign.status,
        costINR: campaign.costINR,
        endsAt: campaign.endsAt.toISOString(),
      },
    },
    { status: 201 }
  );
}
