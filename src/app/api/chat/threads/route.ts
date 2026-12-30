import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { requireActiveSubscription } from "@/lib/subscription/guard";
import { hasActivePaidSubscription } from "@/lib/subscription/plans";
import { ChatThread } from "@/models/ChatThread";
import { ChatMessage } from "@/models/ChatMessage";
import { Property } from "@/models/Property";
import { User } from "@/models/User";
import { createThreadSchema } from "@/schemas/chat";
import { isValidObjectId } from "@/lib/utils";

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({ locked: true, threads: [], totalUnread: 0 });
  }

  await connectDB();
  const user = await User.findById(auth.session.sub).select("role subscription").lean();
  const hasSub = hasActivePaidSubscription(user?.subscription);

  // Strict privacy & paywall rule: do NOT open or leak chat messages before subscription!
  const filter =
    user?.role === "owner" ? { ownerId: auth.session.sub } : { renterId: auth.session.sub };

  if (!hasSub && user?.role !== "admin") {
    const inquiryCount = await ChatThread.countDocuments(filter);
    return NextResponse.json({
      locked: true,
      code: "SUBSCRIPTION_REQUIRED",
      inquiryCount,
      threads: [],
      totalUnread: 0,
      upgradeUrl: "/pricing",
    });
  }

  const queryFilter = user?.role === "admin" ? {} : filter;
  const docs = await ChatThread.find(queryFilter).sort({ lastMessageAt: -1 }).limit(50).lean();

  const threads = docs.map((t) => ({
    id: String(t._id),
    propertyId: String(t.propertyId),
    propertyTitle: t.propertyTitle,
    propertyLocality: t.propertyLocality,
    propertyRent: t.propertyRent,
    propertyImage: t.propertyImage,
    renterId: String(t.renterId),
    renterName: t.renterName,
    ownerId: String(t.ownerId),
    ownerName: t.ownerName,
    lastMessageText: t.lastMessageText,
    lastMessageAt: t.lastMessageAt,
    unreadCount: user?.role === "owner" ? t.ownerUnreadCount : t.renterUnreadCount,
    status: t.status,
  }));

  const totalUnread = threads.reduce((s, t) => s + t.unreadCount, 0);
  return NextResponse.json({ locked: false, threads, totalUnread });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  // Hard server-side subscription gate before ANY chat can be opened
  const subCheck = await requireActiveSubscription(auth.session);
  if (!subCheck.ok) return subCheck.response;

  const body = await request.json();
  const parsed = createThreadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid chat request.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  if (!isValidObjectId(parsed.data.propertyId)) {
    return NextResponse.json({ error: "Invalid property ID." }, { status: 400 });
  }

  await connectDB();
  const property = await Property.findById(parsed.data.propertyId).lean();
  if (!property || property.status !== "approved") {
    return NextResponse.json({ error: "Property not available for messaging." }, { status: 404 });
  }

  if (String(property.ownerId) === auth.session.sub) {
    return NextResponse.json({ error: "You cannot start a chat on your own listing." }, { status: 400 });
  }

  let thread = await ChatThread.findOne({
    propertyId: property._id,
    renterId: auth.session.sub,
    ownerId: property.ownerId,
  });

  if (!thread) {
    thread = await ChatThread.create({
      propertyId: property._id,
      propertyTitle: property.title,
      propertyLocality: property.locality,
      propertyRent: property.rent,
      propertyImage: property.images?.[0]?.url || "/images/properties/living-modern-1.jpg",
      renterId: auth.session.sub,
      renterName: subCheck.userName,
      ownerId: property.ownerId,
      ownerName: property.ownerName || "Property Owner",
      lastMessageText: parsed.data.initialMessage || `Hi! I'm interested in ${property.title}.`,
      lastMessageAt: new Date(),
      lastSenderId: auth.session.sub,
      ownerUnreadCount: 1,
      renterUnreadCount: 0,
    });

    if (parsed.data.initialMessage) {
      await ChatMessage.create({
        threadId: thread._id,
        senderId: auth.session.sub,
        senderName: subCheck.userName,
        senderRole: auth.session.role === "owner" ? "owner" : "renter",
        body: parsed.data.initialMessage,
      });
    }
  }

  return NextResponse.json(
    {
      threadId: String(thread._id),
      thread: {
        id: String(thread._id),
        propertyId: String(thread.propertyId),
        propertyTitle: thread.propertyTitle,
        ownerName: thread.ownerName,
        renterName: thread.renterName,
      },
    },
    { status: 201 }
  );
}
