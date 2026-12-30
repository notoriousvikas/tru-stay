"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Award, Clock, IndianRupee, Plus, Trash2 } from "lucide-react";
import { BENGALURU_ANCHORS, TRANSPORT_MODE_LABELS, type TransportMode } from "@/lib/constants";
import type { PropertyDTO, RankedPropertyResult } from "@/lib/types";
import { useAppContext } from "@/components/providers/auth-context";
import { Badge, Card, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StyledSelect } from "@/components/ui/select";
import { formatHours, formatINR, formatKm, formatMinutes } from "@/lib/utils";

const ComparisonCostChart = dynamic(
  () => import("@/components/charts/cost-charts").then((m) => m.ComparisonCostChart),
  { ssr: false, loading: () => <Skeleton className="h-72 w-full" /> }
);

interface CompareResponse {
  items: RankedPropertyResult[];
  winners: { lowestTrueCostId: string; shortestCommuteId: string; bestOverallId: string };
  summary: string;
}

export function CompareClient({ availableProperties }: { availableProperties: PropertyDTO[] }) {
  const sp = useSearchParams();
  const { compareIds, toggleCompare, clearCompare } = useAppContext();

  const urlIds = sp.get("ids")?.split(",").filter(Boolean) ?? [];
  const activeIds = urlIds.length >= 2 ? urlIds.slice(0, 4) : compareIds;

  const [anchorId, setAnchorId] = useState(sp.get("anchor") || BENGALURU_ANCHORS[0]!.placeId);
  const [mode, setMode] = useState<TransportMode>((sp.get("mode") as TransportMode) || "metro");
  const [commutingDays, setCommutingDays] = useState("22");
  const [selectedIds, setSelectedIds] = useState<string[]>(activeIds);
  const [data, setData] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (selectedIds.length < 2) {
      setData(null);
      return;
    }
    let active = true;
    setLoading(true);
    const preset = BENGALURU_ANCHORS.find((a) => a.placeId === anchorId) ?? BENGALURU_ANCHORS[0]!;
    fetch("/api/compare", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        propertyIds: selectedIds,
        anchor: { placeId: preset.placeId, label: preset.label, lat: preset.lat, lng: preset.lng },
        mode,
        assumptions: { commutingDaysPerMonth: Math.max(1, Math.min(31, Number(commutingDays) || 22)) },
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedIds, anchorId, mode, commutingDays]);

  function addProperty(id: string) {
    if (!id || selectedIds.includes(id) || selectedIds.length >= 4) return;
    setSelectedIds((prev) => [...prev, id]);
    if (!compareIds.includes(id)) toggleCompare(id);
  }

  function removeProperty(id: string) {
    setSelectedIds((prev) => prev.filter((x) => x !== id));
    if (compareIds.includes(id)) toggleCompare(id);
  }

  function loadQuickSample() {
    const sample = availableProperties.slice(0, 3).map((p) => p._id);
    setSelectedIds(sample);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#102c26]">Side-by-Side Comparison</h1>
          <p className="mt-1 text-sm text-[#5c665f]">
            Compare 2 to 4 approved homes across True Monthly Cost, commute hours, and value scores.
          </p>
        </div>
        {selectedIds.length > 0 && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setSelectedIds([]);
              clearCompare();
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear selection
          </Button>
        )}
      </div>

      {/* Modern Pill Controls Dock */}
      <div className="rounded-3xl border border-[#dfd8c7] bg-white p-2.5 sm:p-3 shadow-[0_8px_28px_rgba(16,44,38,0.06)] grid gap-2 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.9fr_0.6fr_1.3fr]">
        <div className="rounded-2xl bg-[#f5f2e9] px-2.5 py-1.5">
          <label htmlFor="cmp-anchor" className="block px-2 text-[9px] font-bold uppercase tracking-widest text-[#5c665f]">
            Daily Anchor
          </label>
          <StyledSelect
            id="cmp-anchor"
            value={anchorId}
            onValueChange={setAnchorId}
            className="border-0 bg-transparent shadow-none h-7 px-2 text-xs font-bold focus-visible:ring-0"
            options={BENGALURU_ANCHORS.map((a) => ({
              value: a.placeId,
              label: a.shortName,
              description: a.label,
              badge: a.category.replace("-", " "),
            }))}
          />
        </div>
        <div className="rounded-2xl bg-[#f5f2e9] px-2.5 py-1.5">
          <label htmlFor="cmp-mode" className="block px-2 text-[9px] font-bold uppercase tracking-widest text-[#5c665f]">
            Transport Mode
          </label>
          <StyledSelect
            id="cmp-mode"
            value={mode}
            onValueChange={(v) => setMode(v as TransportMode)}
            className="border-0 bg-transparent shadow-none h-7 px-2 text-xs font-bold focus-visible:ring-0"
            options={(Object.keys(TRANSPORT_MODE_LABELS) as TransportMode[]).map((m) => ({
              value: m,
              label: TRANSPORT_MODE_LABELS[m],
            }))}
          />
        </div>
        <div className="rounded-2xl bg-[#f5f2e9] px-3.5 py-1.5">
          <label htmlFor="cmp-days" className="block text-[9px] font-bold uppercase tracking-widest text-[#5c665f]">
            Days / Month
          </label>
          <input
            id="cmp-days"
            type="number"
            min={1}
            max={31}
            value={commutingDays}
            onChange={(e) => setCommutingDays(e.target.value)}
            className="h-7 w-full bg-transparent text-xs font-bold text-[#102c26] focus:outline-none tabular-nums"
          />
        </div>
        <div className="rounded-2xl bg-[#f5f2e9] px-2.5 py-1.5">
          <label htmlFor="cmp-add" className="block px-2 text-[9px] font-bold uppercase tracking-widest text-[#5c665f]">
            Add Home ({selectedIds.length}/4)
          </label>
          <StyledSelect
            id="cmp-add"
            value=""
            placeholder={selectedIds.length >= 4 ? "Max 4 selected" : "Select listing..."}
            disabled={selectedIds.length >= 4}
            className="border-0 bg-transparent shadow-none h-7 px-2 text-xs font-bold focus-visible:ring-0"
            onValueChange={(val) => {
              if (val) addProperty(val);
            }}
            options={availableProperties
              .filter((p) => !selectedIds.includes(p._id))
              .map((p) => ({
                value: p._id,
                label: p.title,
                description: `${p.locality} · ${p.bhk} BHK · Rent ₹${p.rent.toLocaleString("en-IN")}`,
              }))}
          />
        </div>
      </div>

      {selectedIds.length < 2 ? (
        <Card className="p-10 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-[#102c26]">Select at least 2 properties to compare</h2>
          <p className="text-sm text-[#5c665f] max-w-md mx-auto">
            Add listings from the search page or load a quick 3-home sample comparison to see how rent vs commute trades off.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={loadQuickSample}>
              <Plus className="h-4 w-4" />
              Compare 3 sample homes
            </Button>
            <Button asChild variant="outline">
              <Link href="/search">Browse homes</Link>
            </Button>
          </div>
        </Card>
      ) : loading || !data ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <div className="space-y-6">
          {/* Trade-off Summary */}
          <Card className="p-5 bg-[#f0f4ef] border-[#c5d6c8]">
            <div className="text-xs font-bold uppercase tracking-wider text-[#102c26]">Trade-off Summary</div>
            <p className="mt-1.5 text-sm font-medium text-[#102c26] leading-relaxed">{data.summary}</p>
          </Card>

          {/* Stacked Cost Chart */}
          <Card className="p-5 space-y-2">
            <h2 className="font-display text-lg font-bold text-[#102c26]">Monthly Cost Breakdown Comparison</h2>
            <p className="text-xs text-[#5c665f]">Refundable deposits are excluded from monthly totals.</p>
            <ComparisonCostChart items={data.items} />
          </Card>

          {/* Responsive comparison table */}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#ebe6d8]">
                  <tr>
                    <th className="px-4 py-3.5 text-xs uppercase tracking-wide text-[#5c665f] w-44">Metric</th>
                    {data.items.map((item) => {
                      const isBest = item.property._id === data.winners.bestOverallId;
                      const isCheapest = item.property._id === data.winners.lowestTrueCostId;
                      const isFastest = item.property._id === data.winners.shortestCommuteId;
                      return (
                        <th key={item.property._id} className="px-4 py-3.5 min-w-[210px] align-top">
                          <div className="flex items-start justify-between gap-2">
                            <Link href={`/properties/${item.property._id}`} className="font-display font-bold text-[#102c26] hover:text-[#102c26] leading-snug">
                              {item.property.title}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeProperty(item.property._id)}
                              className="text-[#94a3b8] hover:text-[#b91c1c] cursor-pointer"
                              aria-label="Remove from comparison"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {isBest && <Badge variant="success"><Award className="h-3 w-3" /> Best Match</Badge>}
                            {isCheapest && <Badge variant="default"><IndianRupee className="h-3 w-3" /> Lowest Cost</Badge>}
                            {isFastest && <Badge variant="amber"><Clock className="h-3 w-3" /> Shortest</Badge>}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfd8c7]">
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#102c26]">True Monthly Cost</td>
                    {data.items.map((i) => (
                      <td key={i.property._id} className="px-4 py-3 font-display text-xl font-extrabold text-[#102c26] tabular-nums">
                        {formatINR(i.cost.trueMonthlyCost)}/mo
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[#5c665f]">Base Rent</td>
                    {data.items.map((i) => (
                      <td key={i.property._id} className="px-4 py-3 tabular-nums font-medium">{formatINR(i.property.rent)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[#5c665f]">Transport ({TRANSPORT_MODE_LABELS[mode]})</td>
                    {data.items.map((i) => (
                      <td key={i.property._id} className="px-4 py-3 tabular-nums font-medium text-[#102c26]">{formatINR(i.cost.monthlyTransportCost)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[#5c665f]">Maintenance + Parking</td>
                    {data.items.map((i) => (
                      <td key={i.property._id} className="px-4 py-3 tabular-nums">{formatINR(i.property.maintenance + i.cost.recurringParking)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[#5c665f]">One-way Commute</td>
                    {data.items.map((i) => (
                      <td key={i.property._id} className="px-4 py-3 font-semibold text-[#c88b52]">
                        {formatMinutes(i.commute.durationMinutes)} ({formatKm(i.commute.distanceKm)})
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[#5c665f]">Monthly Travel Hours</td>
                    {data.items.map((i) => (
                      <td key={i.property._id} className="px-4 py-3 tabular-nums">{formatHours(i.cost.monthlyCommuteHours)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[#5c665f]">Refundable Deposit (Upfront)</td>
                    {data.items.map((i) => (
                      <td key={i.property._id} className="px-4 py-3 tabular-nums">{formatINR(i.property.deposit)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[#5c665f]">Locality / Size</td>
                    {data.items.map((i) => (
                      <td key={i.property._id} className="px-4 py-3 capitalize">
                        {i.property.locality} • {i.property.bhk}BHK • {i.property.furnishing.replace("-", " ")}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[#5c665f]">Best Value Score (Heuristic)</td>
                    {data.items.map((i) => (
                      <td key={i.property._id} className="px-4 py-3">
                        <Badge variant={i.score.totalScore >= 80 ? "success" : "default"}>{i.score.totalScore}/100</Badge>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
