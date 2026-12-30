import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { updateAdSchema } from "@/schemas/wallet-ads";
import { AdCampaign } from "@/models/AdCampaign";
import { invalidatePropertyCache } from "@/lib/db/property-service";
import { isValidObjectId } from "@/lib/utils";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(request, ["owner", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid campaign ID." }, { status: 400 });
  }

  const body = await request.json();
  const parsed = updateAdSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  await connectDB();
  const campaign = await AdCampaign.findById(id);
  if (!campaign) {
    return NextResponse.json({ error: "Ad campaign not found." }, { status: 404 });
  }
  if (auth.session.role !== "admin" && String(campaign.ownerId) !== auth.session.sub) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const nextStatus =
    parsed.data.action === "pause"
      ? "paused"
      : parsed.data.action === "resume"
        ? "active"
        : "ended";

  if (nextStatus === "active" && new Date(campaign.endsAt) <= new Date()) {
    return NextResponse.json({ error: "Campaign has already expired." }, { status: 400 });
  }

  await AdCampaign.updateOne({ _id: campaign._id }, { $set: { status: nextStatus } });
  invalidatePropertyCache();

  return NextResponse.json({
    message:
      nextStatus === "paused"
        ? "Ad paused."
        : nextStatus === "active"
          ? "Ad resumed and pinned on top."
          : "Ad campaign ended.",
    status: nextStatus,
  });
}
