import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { requireActiveSubscription } from "@/lib/subscription/guard";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { ChatThread } from "@/models/ChatThread";
import { ChatMessage } from "@/models/ChatMessage";
import { sendMessageSchema } from "@/schemas/chat";
import { isValidObjectId } from "@/lib/utils";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  const rl = checkRateLimit(`chat:${auth.session.sub}:${getClientIp(request)}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Sending messages too quickly. Please wait a moment." }, { status: 429 });
  }

  // Hard server-side subscription gate
  const subCheck = await requireActiveSubscription(auth.session);
  if (!subCheck.ok) return subCheck.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Chat thread not found." }, { status: 404 });
  }

  const body = await request.json();
  const parsed = sendMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid message.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  await connectDB();
  const thread = await ChatThread.findById(id);
  if (!thread) {
    return NextResponse.json({ error: "Chat thread not found." }, { status: 404 });
  }

  const isRenter = String(thread.renterId) === auth.session.sub;
  const isOwner = String(thread.ownerId) === auth.session.sub;
  if (!isRenter && !isOwner) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const message = await ChatMessage.create({
    threadId: thread._id,
    senderId: auth.session.sub,
    senderName: subCheck.userName,
    senderRole: isOwner ? "owner" : "renter",
    body: parsed.data.body,
  });

  thread.lastMessageText = parsed.data.body.slice(0, 160);
  thread.lastMessageAt = new Date();
  thread.lastSenderId = auth.session.sub as unknown as typeof thread.lastSenderId;
  if (isRenter) {
    thread.ownerUnreadCount += 1;
  } else {
    thread.renterUnreadCount += 1;
  }
  await thread.save();

  return NextResponse.json(
    {
      message: {
        id: String(message._id),
        senderId: String(message.senderId),
        senderName: message.senderName,
        senderRole: message.senderRole,
        body: message.body,
        createdAt: message.createdAt,
      },
    },
    { status: 201 }
  );
}
