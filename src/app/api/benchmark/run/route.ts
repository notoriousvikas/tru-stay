import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { benchmarkRunSchema } from "@/schemas/ai";
import { executeBenchmark } from "@/lib/benchmark/runner";
import { tryConnectDB } from "@/lib/db/mongoose";
import { BenchmarkRun } from "@/models/BenchmarkRun";
import { recordApiEvent } from "@/lib/telemetry";
import { isValidObjectId } from "@/lib/utils";

export async function POST(request: Request) {
  const auth = await requireApiRole(request, ["admin"]);
  if (!auth.ok) return auth.response;

  const started = Date.now();
  const body = await request.json().catch(() => ({}));
  const parsed = benchmarkRunSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid benchmark payload", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const report = await executeBenchmark(parsed.data);

  let persistedId: string | null = null;
  if (await tryConnectDB()) {
    const doc = await BenchmarkRun.create({
      runBy: isValidObjectId(auth.session.sub) ? auth.session.sub : undefined,
      datasetName: report.datasetName,
      propertyCount: report.propertyCount,
      scenarioCount: report.scenarioCount,
      mode: report.mode,
      metrics: report.metrics,
      testCases: report.testCases,
      conditions: report.conditions,
      notes: report.notes,
    });
    persistedId = String(doc._id);
  }

  recordApiEvent({
    route: "/api/benchmark/run",
    method: "POST",
    statusCode: 200,
    durationMs: Date.now() - started,
    service: "benchmark",
  });

  return NextResponse.json({ id: persistedId, report });
}
