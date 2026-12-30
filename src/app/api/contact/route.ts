import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { tryConnectDB } from "@/lib/db/mongoose";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { isSameOriginMutation } from "@/lib/auth/session";
import { ContactInquiry } from "@/models/ContactInquiry";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email address").max(140),
  topic: z
    .enum(["general", "renter_help", "owner_listing", "payments", "partnership", "feedback"])
    .default("general"),
  message: z.string().trim().min(10, "Please share at least 10 characters").max(2000),
});

export async function POST(request: Request) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const rl = checkRateLimit(`contact:${getClientIp(request)}`, 8, 60_000 * 10);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many messages sent. Please wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form fields.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const referenceNo = `TS-INQ-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const connected = await tryConnectDB();
  if (connected) {
    await ContactInquiry.create({
      referenceNo,
      name: parsed.data.name,
      email: parsed.data.email,
      topic: parsed.data.topic,
      message: parsed.data.message,
      status: "new",
    });
  }

  return NextResponse.json(
    {
      referenceNo,
      message: connected
        ? `Thanks, ${parsed.data.name}! Your inquiry (${referenceNo}) has been received.`
        : `Thanks, ${parsed.data.name}! Message validated (${referenceNo} — offline demo mode).`,
    },
    { status: 201 }
  );
}
