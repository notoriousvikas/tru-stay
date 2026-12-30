import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { getMemoryUsageSummary, getRecentMemoryLogs } from "@/lib/telemetry";
import { tryConnectDB } from "@/lib/db/mongoose";
import { ApiLog } from "@/models/ApiLog";
import { getEnvStatus } from "@/lib/env";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["admin"]);
  if (!auth.ok) return auth.response;

  const memoryLogs = getRecentMemoryLogs(80);
  const summary = getMemoryUsageSummary();
  let dbLogs: Array<Record<string, unknown>> = [];

  if (await tryConnectDB()) {
    dbLogs = (await ApiLog.find().sort({ createdAt: -1 }).limit(80).lean()) as unknown as Array<
      Record<string, unknown>
    >;
  }

  return NextResponse.json({
    envStatus: getEnvStatus(),
    summary,
    memoryLogs,
    dbLogs: dbLogs.map((l) => ({
      id: String(l._id),
      route: l.route,
      method: l.method,
      statusCode: l.statusCode,
      durationMs: l.durationMs,
      service: l.service,
      errorMessage: l.errorMessage,
      timestamp: l.createdAt,
    })),
  });
}
