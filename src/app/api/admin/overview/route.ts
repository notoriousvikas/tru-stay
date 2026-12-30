import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { getEnvStatus, hasMongoUri } from "@/lib/env";
import { User } from "@/models/User";
import { Property } from "@/models/Property";
import { BenchmarkRun } from "@/models/BenchmarkRun";
import { SubscriptionOrder } from "@/models/SubscriptionOrder";
import { ChatThread } from "@/models/ChatThread";
import { getMemoryUsageSummary } from "@/lib/telemetry";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["admin"]);
  if (!auth.ok) return auth.response;

  const envStatus = getEnvStatus();
  const apiUsage = getMemoryUsageSummary();

  if (!hasMongoUri()) {
    return NextResponse.json({ error: "MongoDB Atlas is not configured." }, { status: 503 });
  }

  await connectDB();
  const [
    totalUsers,
    totalOwners,
    totalRenters,
    totalListings,
    pendingListings,
    approvedListings,
    rejectedListings,
    activeSubscriptions,
    totalChatThreads,
    latestBenchmark,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "owner" }),
    User.countDocuments({ role: "renter" }),
    Property.countDocuments(),
    Property.countDocuments({ status: "pending" }),
    Property.countDocuments({ status: "approved" }),
    Property.countDocuments({ status: "rejected" }),
    User.countDocuments({ "subscription.status": "active", "subscription.plan": { $ne: "free" } }),
    ChatThread.countDocuments(),
    BenchmarkRun.findOne().sort({ createdAt: -1 }).lean(),
  ]);
  const ordersAgg = await SubscriptionOrder.aggregate([
    { $match: { status: "paid_demo" } },
    { $group: { _id: null, total: { $sum: "$amountINR" }, count: { $sum: 1 } } },
  ]).catch(() => []);
  const demoRevenueINR = ordersAgg?.[0]?.total ?? 0;

  return NextResponse.json({
    counts: {
      totalUsers,
      totalOwners,
      totalRenters,
      totalListings,
      pendingListings,
      approvedListings,
      rejectedListings,
      activeSubscriptions,
      totalChatThreads,
      demoRevenueINR,
    },
    envStatus,
    apiUsage,
    latestBenchmark,
  });
}
