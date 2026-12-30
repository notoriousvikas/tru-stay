import { NextResponse } from "next/server";
import { tryConnectDB } from "@/lib/db/mongoose";
import { trackAdSchema } from "@/schemas/wallet-ads";
import { AdCampaign } from "@/models/AdCampaign";
import { isValidObjectId } from "@/lib/utils";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = trackAdSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const connected = await tryConnectDB();
  if (!connected) return NextResponse.json({ ok: true });

  const incField = parsed.data.event === "click" ? { clicks: 1 } : { impressions: 1 };
  await AdCampaign.updateOne({ _id: id, status: "active" }, { $inc: incField });
  return NextResponse.json({ ok: true });
}
