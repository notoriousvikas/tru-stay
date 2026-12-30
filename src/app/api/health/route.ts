import { NextResponse } from "next/server";
import { tryConnectDB } from "@/lib/db/mongoose";
import { hasLiveAiKey, hasLiveMapsServerKey, hasMongoUri, isDemoMode } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  const mongoConfigured = hasMongoUri();
  const dbConnected = mongoConfigured ? await tryConnectDB() : false;
  const demoMode = isDemoMode();
  const status = !mongoConfigured || dbConnected ? "ok" : "degraded";

  return NextResponse.json(
    {
      status,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      latencyMs: Date.now() - started,
      checks: {
        database: dbConnected ? "connected" : mongoConfigured ? "unreachable" : "not_configured",
        aiProvider: hasLiveAiKey() ? "configured" : "deterministic_fallback",
        mapsProvider: hasLiveMapsServerKey() ? "google_maps_live" : "demo_estimate",
        demoMode,
      },
    },
    {
      status: status === "ok" ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
