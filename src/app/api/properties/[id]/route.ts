import { NextResponse } from "next/server";
import { getPropertyByIdPublic } from "@/lib/db/property-service";
import { tryConnectDB } from "@/lib/db/mongoose";
import { Property } from "@/models/Property";
import { User } from "@/models/User";
import { isValidObjectId } from "@/lib/utils";
import { getSessionFromRequest } from "@/lib/auth/session";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { property, dataSource } = await getPropertyByIdPublic(id);

  if (!property) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }

  const session = await getSessionFromRequest(request);
  // Non-approved properties are visible only to their owner or an admin
  if (
    property.status !== "approved" &&
    (!session || (session.role !== "admin" && session.sub !== property.ownerId))
  ) {
    return NextResponse.json({ error: "Property not available." }, { status: 404 });
  }

  // Record real view + recently viewed history asynchronously
  if (dataSource === "mongodb" && isValidObjectId(id) && property.status === "approved") {
    const dbOk = await tryConnectDB();
    if (dbOk) {
      await Property.updateOne({ _id: id }, { $inc: { viewsCount: 1 } }).catch(() => {});
      if (session && isValidObjectId(session.sub)) {
        await User.updateOne(
          { _id: session.sub },
          {
            $pull: { recentlyViewedPropertyIds: id },
          }
        ).catch(() => {});
        await User.updateOne(
          { _id: session.sub },
          {
            $push: { recentlyViewedPropertyIds: { $each: [id], $position: 0, $slice: 12 } },
          }
        ).catch(() => {});
      }
    }
  }

  return NextResponse.json({ property, dataSource });
}
