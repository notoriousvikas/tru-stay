"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Link from "next/link";
import { cachedFetchJson } from "@/lib/cache/client-cache";
import { BENGALURU_ANCHORS, type TransportMode } from "@/lib/constants";
import { motion } from "framer-motion";
import { Badge, Card, Skeleton } from "@/components/ui/card";
import { StyledSelect } from "@/components/ui/select";
import { formatINR, formatMinutes } from "@/lib/utils";
import { ArrowRight, Bike, Bus, Car, Footprints, MapPin, Navigation, TrainFront } from "lucide-react";

const MODE_PILLS: Array<{ id: TransportMode; label: string; icon: typeof TrainFront }> = [
  { id: "metro", label: "Metro", icon: TrainFront },
  { id: "bus", label: "Bus", icon: Bus },
  { id: "bike", label: "Bike", icon: Bike },
  { id: "car", label: "Car", icon: Car },
  { id: "cab", label: "Cab", icon: Navigation },
  { id: "walking", label: "Walk", icon: Footprints },
];

const AreaValueBarChart = dynamic(
  () => import("@/components/charts/cost-charts").then((m) => m.AreaValueBarChart),
  { ssr: false, loading: () => <Skeleton className="h-80 w-full" /> }
);
const RentVsCommuteScatterChart = dynamic(
  () => import("@/components/charts/cost-charts").then((m) => m.RentVsCommuteScatterChart),
  { ssr: false, loading: () => <Skeleton className="h-80 w-full" /> }
);

interface AreaSummary {
  locality: string;
  listingCount: number;
  avgRent: number;
  avgTransportCost: number;
  avgTrueMonthlyCost: number;
  avgCommuteMinutes: number;
  avgValueScore: number;
}

interface ScatterPoint {
  id: string;
  title: string;
  locality: string;
  rent: number;
  trueMonthlyCost: number;
  transportCost: number;
  commuteMinutes: number;
}

export function AreasClient() {
  const [anchorPlaceId, setAnchorPlaceId] = useState(BENGALURU_ANCHORS[0]!.placeId);
  const [mode, setMode] = useState<TransportMode>("metro");
  const [areas, setAreas] = useState<AreaSummary[]>([]);
  const [scatter, setScatter] = useState<ScatterPoint[]>([]);
  const [routeMode, setRouteMode] = useState("demo_estimate");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const url = `/api/areas?anchorPlaceId=${encodeURIComponent(anchorPlaceId)}&mode=${encodeURIComponent(mode)}`;
    setLoading(true);
    cachedFetchJson<{
      areas?: AreaSummary[];
      scatter?: ScatterPoint[];
      routeMode?: string;
    }>(url, 60_000)
      .then((d) => {
        if (!active) return;
        setAreas(d.areas ?? []);
        setScatter(d.scatter ?? []);
        setRouteMode(d.routeMode ?? "demo_estimate");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [anchorPlaceId, mode]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#102c26]">Best Value Areas</h1>
          <p className="mt-1 text-sm text-[#5c665f]">
            Aggregated True Monthly Cost and commute duration by Bengaluru locality.
          </p>
        </div>
        <Badge variant={routeMode === "google_maps_live" ? "success" : "amber"}>
          {routeMode === "google_maps_live" ? "Live Google Maps" : "Demo Estimate Data"}
        </Badge>
      </div>

      {/* Modern Unified Pill Filter Dock */}
      <div className="rounded-3xl lg:rounded-full border border-[#dfd8c7] bg-white p-2 shadow-[0_8px_28px_rgba(16,44,38,0.06)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
        <div className="w-full lg:w-[340px] shrink-0 rounded-full bg-[#f5f2e9] px-2 py-1">
          <StyledSelect
            id="area-anchor"
            value={anchorPlaceId}
            onValueChange={setAnchorPlaceId}
            icon={<MapPin className="h-4 w-4 text-[#102c26]" />}
            className="border-0 bg-transparent shadow-none h-9 focus-visible:ring-0"
            options={BENGALURU_ANCHORS.map((a) => ({
              value: a.placeId,
              label: a.shortName,
              description: a.label,
              badge: a.category.replace("-", " "),
            }))}
          />
        </div>

        <div className="hidden lg:block h-7 w-px bg-[#dfd8c7]" />

        {/* Gliding Segmented Mode Pill Switcher */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 lg:pb-0">
          {MODE_PILLS.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active ? "text-[#f5f2e9]" : "text-[#5c665f] hover:text-[#102c26] hover:bg-[#f5f2e9]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="areas-mode-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#102c26] shadow-xs"
                  />
                )}
                <Icon className={`relative z-10 h-3.5 w-3.5 ${active ? "text-[#d8f36a]" : ""}`} />
                <span className="relative z-10">{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="p-5 space-y-3">
              <h2 className="font-display text-lg font-bold text-[#102c26]">Average Rent vs Transport by Locality</h2>
              <p className="text-xs text-[#5c665f]">Stacked monthly averages for 22 commuting days.</p>
              <AreaValueBarChart areas={areas} />
            </Card>
            <Card className="p-5 space-y-3">
              <h2 className="font-display text-lg font-bold text-[#102c26]">True Monthly Cost vs Commute Trade-off</h2>
              <p className="text-xs text-[#5c665f]">Bubble size indicates monthly transport expense. Bottom-left is ideal.</p>
              <RentVsCommuteScatterChart points={scatter} />
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#ebe6d8] text-xs uppercase tracking-wide text-[#5c665f]">
                  <tr>
                    <th className="px-4 py-3">Locality</th>
                    <th className="px-4 py-3 text-right">Listings</th>
                    <th className="px-4 py-3 text-right">Avg Rent</th>
                    <th className="px-4 py-3 text-right">Avg Transport</th>
                    <th className="px-4 py-3 text-right">Avg True Cost</th>
                    <th className="px-4 py-3 text-right">Avg Commute</th>
                    <th className="px-4 py-3 text-right">Heuristic Score</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfd8c7]">
                  {areas.map((a) => (
                    <tr key={a.locality} className="hover:bg-[#f5f2e9]">
                      <td className="px-4 py-3 font-semibold text-[#102c26]">{a.locality}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{a.listingCount}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatINR(a.avgRent)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#102c26]">{formatINR(a.avgTransportCost)}</td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">{formatINR(a.avgTrueMonthlyCost)}</td>
                      <td className="px-4 py-3 text-right text-[#c88b52] font-medium">{formatMinutes(a.avgCommuteMinutes)}</td>
                      <td className="px-4 py-3 text-right">
                        <Badge variant="default">{a.avgValueScore}/100</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/search?anchor=${anchorPlaceId}&mode=${mode}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#102c26] hover:underline"
                        >
                          Explore <ArrowRight className="h-3 w-3" />
                        </Link>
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
