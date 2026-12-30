"use client";

import { useEffect, useState } from "react";
import { Play, CheckCircle2, AlertTriangle } from "lucide-react";
import { Badge, Card, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { BenchmarkRunReport } from "@/lib/benchmark/runner";
import { toast } from "sonner";
import { formatTimestamp } from "@/lib/utils";

export default function AdminBenchmarksPage() {
  const [runs, setRuns] = useState<Array<BenchmarkRunReport & { id: string }>>([]);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/benchmark/results");
    if (res.ok) {
      const d = await res.json();
      setRuns(d.runs ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function runNow() {
    setRunning(true);
    try {
      const humanRatings = Object.entries(ratings).map(([scenarioId, rating]) => ({
        scenarioId,
        rating,
      }));
      const res = await fetch("/api/benchmark/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notes: "Triggered via Admin Benchmark Console",
          humanRatings: humanRatings.length ? humanRatings : undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Sign in as Admin to execute and persist benchmark runs.");
        return;
      }
      toast.success("Benchmark completed!");
      await load();
    } finally {
      setRunning(false);
    }
  }

  const latest = runs[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#102c26]">Benchmark Evaluation</h1>
          <p className="text-sm text-[#5c665f] mt-1">
            Curated 12-property Bengaluru dataset across 5 renter scenarios. Actual measured metrics only.
          </p>
        </div>
        <Button onClick={runNow} disabled={running}>
          <Play className="h-4 w-4" />
          {running ? "Running evaluation..." : "Run Benchmark Now"}
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-80 w-full" />
      ) : !latest ? (
        <Card className="p-6 text-sm text-[#5c665f]">No benchmark results yet.</Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <div className="text-xs text-[#5c665f] font-medium">Cost Formula Exact Match</div>
              <div className="mt-1 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">
                {latest.metrics.costCalculationExactMatchRate}%
              </div>
              <div className="text-[11px] text-[#5c665f]">Verified against manual math</div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-[#5c665f] font-medium">Constraint Satisfaction</div>
              <div className="mt-1 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">
                {latest.metrics.constraintSatisfactionRate}%
              </div>
              <div className="text-[11px] text-[#5c665f]">Eligible homes obey hard caps</div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-[#5c665f] font-medium">Rent vs True Cost Flip</div>
              <div className="mt-1 font-display text-2xl font-extrabold text-[#c88b52] tabular-nums">
                {latest.metrics.rankingDivergenceCount} / {latest.scenarioCount}
              </div>
              <div className="text-[11px] text-[#5c665f]">Scenarios where #1 home changed</div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-[#5c665f] font-medium">Avg Search Latency</div>
              <div className="mt-1 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">
                {latest.metrics.avgSearchLatencyMs} ms
              </div>
              <div className="text-[11px] text-[#5c665f]">
                Human Rating: {latest.metrics.avgHumanRating ?? "Not rated"}
              </div>
            </Card>
          </div>

          <Card className="p-4 bg-[#f5f2e9] space-y-1 text-xs text-[#334155]">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={latest.mode === "google_maps_live" ? "success" : "amber"}>
                {latest.mode === "google_maps_live" ? "Live Google Maps" : "Demo Estimate Mode"}
              </Badge>
              <span className="text-[#5c665f]">Run: {formatTimestamp(latest.createdAt)}</span>
            </div>
            <p className="pt-1"><strong>Route Comparison Note:</strong> {latest.metrics.routeEstimateDeltaSummary}</p>
            <p className="text-[#5c665f]"><strong>Test Conditions:</strong> {latest.conditions}</p>
          </Card>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#ebe6d8] text-xs uppercase tracking-wide text-[#5c665f]">
                  <tr>
                    <th className="px-4 py-3">Scenario</th>
                    <th className="px-4 py-3">Checks</th>
                    <th className="px-4 py-3">Rent-Only #1 vs True-Cost #1</th>
                    <th className="px-4 py-3 text-right">Latency</th>
                    <th className="px-4 py-3 text-right">Rate (1–5)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfd8c7]">
                  {latest.testCases.map((tc) => (
                    <tr key={tc.scenarioId} className="hover:bg-[#f5f2e9]">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#102c26]">{tc.scenarioTitle}</div>
                        <div className="text-xs text-[#5c665f]">{tc.expectedConstraints}</div>
                      </td>
                      <td className="px-4 py-3 text-xs space-y-1">
                        <div className="flex items-center gap-1 text-[#065f46]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Cost: {tc.costFormulaMatches ? "Exact" : "Mismatch"}
                        </div>
                        <div className={`flex items-center gap-1 ${tc.passedConstraints ? "text-[#065f46]" : "text-[#b91c1c]"}`}>
                          {tc.passedConstraints ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                          Constraints: {tc.passedConstraints ? "Pass" : "Fail"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div>Rent #1: <strong>{tc.rentOnlyTopTitle}</strong></div>
                        <div>True #1: <strong>{tc.trueCostTopTitle}</strong></div>
                        {tc.rankChanged && <Badge variant="amber" className="mt-1">Ranking Changed</Badge>}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-xs">{tc.latencyMs} ms</td>
                      <td className="px-4 py-3 text-right">
                        <select
                          aria-label={`Rate ${tc.scenarioTitle}`}
                          value={ratings[tc.scenarioId] ?? tc.humanRating ?? ""}
                          onChange={(e) => setRatings((prev) => ({ ...prev, [tc.scenarioId]: Number(e.target.value) }))}
                          className="h-8 rounded border border-[#d5cdba] bg-white px-2 text-xs"
                        >
                          <option value="">—</option>
                          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}/5</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
