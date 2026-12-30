"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { BookmarkPlus, GitCompareArrows, Map as MapIcon, MapPin, SlidersHorizontal, Sparkles, TrainFront } from "lucide-react";
import {
  BENGALURU_ANCHORS,
  PROPERTY_AMENITIES,
  TRANSPORT_MODE_LABELS,
  type FurnishingType,
  type TransportMode,
} from "@/lib/constants";
import type { RankedPropertyResult } from "@/lib/types";
import type { RouteAnchor } from "@/lib/maps/google-maps";
import { PropertyCard } from "@/components/property/property-card";
import { Button } from "@/components/ui/button";
import { Badge, Card, Skeleton } from "@/components/ui/card";
import { Label } from "@/components/ui/input";
import { StyledSelect } from "@/components/ui/select";
import { useAppContext } from "@/components/providers/auth-context";
import { toast } from "sonner";
import { formatINR } from "@/lib/utils";

const InteractiveBengaluruMap = dynamic(
  () => import("@/components/maps/bengaluru-map").then((m) => m.InteractiveBengaluruMap),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[520px] w-full rounded-xl" />,
  }
);

interface SearchApiResponse {
  items: RankedPropertyResult[];
  allMatchedCount: number;
  eligibleCount: number;
  totalCatalogScanned: number;
  page: number;
  totalPages: number;
  anchor: RouteAnchor;
  mode: TransportMode;
  dataSource: "mongodb" | "demo_fallback";
  routeMode: "google_maps_live" | "demo_estimate";
  latencyMs: number;
}

export function SearchClient({ initialData }: { initialData: SearchApiResponse }) {
  const searchParams = useSearchParams();
  const { user, compareIds } = useAppContext();

  const initialAnchorId = searchParams.get("anchor") || initialData.anchor.placeId;
  const initialBudget = searchParams.get("maxBudget") || "";
  const initialMode = (searchParams.get("mode") as TransportMode) || initialData.mode;

  const [anchorPlaceId, setAnchorPlaceId] = useState(initialAnchorId);
  const [mode, setMode] = useState<TransportMode>(initialMode);
  const [maxBudget, setMaxBudget] = useState(initialBudget);
  const [maxCommuteMinutes, setMaxCommuteMinutes] = useState("60");
  const [commutingDays, setCommutingDays] = useState("22");
  const [selectedBhk, setSelectedBhk] = useState<number[]>([]);
  const [selectedFurnishing, setSelectedFurnishing] = useState<FurnishingType[]>([]);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<"best_value" | "true_cost" | "rent" | "commute">("best_value");
  const [includeOverBudget, setIncludeOverBudget] = useState(false);
  const [showMap, setShowMap] = useState(true);
  const [page, setPage] = useState(1);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  const [data, setData] = useState<SearchApiResponse>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(false);

  const runSearch = useCallback(
    async (targetPage = 1, recordHistory = false) => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setLoading(true);
      setError(null);

      const preset = BENGALURU_ANCHORS.find((a) => a.placeId === anchorPlaceId) ?? BENGALURU_ANCHORS[0]!;
      try {
        const res = await fetch("/api/properties/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: ctrl.signal,
          body: JSON.stringify({
            anchor: { placeId: preset.placeId, label: preset.label, lat: preset.lat, lng: preset.lng },
            mode,
            maxBudget: maxBudget ? Number(maxBudget) : undefined,
            maxCommuteMinutes: maxCommuteMinutes ? Number(maxCommuteMinutes) : undefined,
            bhk: selectedBhk.length ? selectedBhk : undefined,
            furnishing: selectedFurnishing.length ? selectedFurnishing : undefined,
            amenities: selectedAmenities.length ? selectedAmenities : undefined,
            assumptions: { commutingDaysPerMonth: Math.max(1, Math.min(31, Number(commutingDays) || 22)) },
            sortBy,
            includeOverBudget,
            page: targetPage,
            limit: 12,
            recordHistory,
          }),
        });
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody.error || "Search request failed");
        }
        const json = (await res.json()) as SearchApiResponse;
        setData(json);
        setPage(targetPage);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load search results.");
      } finally {
        setLoading(false);
      }
    },
    [anchorPlaceId, mode, maxBudget, maxCommuteMinutes, selectedBhk, selectedFurnishing, selectedAmenities, commutingDays, sortBy, includeOverBudget]
  );

  // Debounced auto-search when filters change after initial mount
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      if (initialAnchorId !== initialData.anchor.placeId || initialBudget || initialMode !== initialData.mode) {
        void runSearch(1, false);
      }
      return;
    }
    const timer = setTimeout(() => {
      void runSearch(1, false);
    }, 260);
    return () => clearTimeout(timer);
  }, [runSearch, initialAnchorId, initialBudget, initialMode, initialData.anchor.placeId, initialData.mode]);

  async function handleSaveSearch() {
    if (!user) {
      toast.info("Sign in to save searches.");
      return;
    }
    const preset = BENGALURU_ANCHORS.find((a) => a.placeId === anchorPlaceId) ?? BENGALURU_ANCHORS[0]!;
    const res = await fetch("/api/user/searches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `${preset.shortName} • ${TRANSPORT_MODE_LABELS[mode]}${maxBudget ? ` (≤ ${formatINR(Number(maxBudget))})` : ""}`,
        anchor: { placeId: preset.placeId, label: preset.label, lat: preset.lat, lng: preset.lng },
        mode,
        filters: {
          maxBudget: maxBudget ? Number(maxBudget) : undefined,
          maxCommuteMinutes: maxCommuteMinutes ? Number(maxCommuteMinutes) : undefined,
          bhk: selectedBhk.length ? selectedBhk : undefined,
          furnishing: selectedFurnishing.length ? selectedFurnishing : undefined,
          amenities: selectedAmenities.length ? selectedAmenities : undefined,
        },
        assumptions: { commutingDaysPerMonth: Number(commutingDays) || 22 },
      }),
    });
    if (res.ok) toast.success("Search saved to your dashboard");
    else {
      const d = await res.json().catch(() => ({}));
      toast.error(d.error || "Could not save search.");
    }
  }

  function toggleBhk(b: number) {
    setSelectedBhk((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
  }

  function toggleFurnishing(f: FurnishingType) {
    setSelectedFurnishing((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));
  }

  function toggleAmenity(a: string) {
    setSelectedAmenities((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-5">
      {/* Modern Floating Capsule Search & Filter Dock */}
      <div className="rounded-3xl border border-[#dfd8c7] bg-white p-2.5 sm:p-3 shadow-[0_8px_28px_rgba(16,44,38,0.06)] space-y-3">
        <div className="grid grid-cols-2 gap-2 lg:flex lg:items-center lg:gap-2">
          {/* Anchor inset capsule */}
          <div className="col-span-2 lg:flex-1 lg:min-w-[220px] rounded-2xl bg-[#f5f2e9] px-2.5 py-1.5">
            <label htmlFor="search-anchor" className="block px-2 text-[9px] font-bold uppercase tracking-widest text-[#5c665f]">
              Workplace / College
            </label>
            <StyledSelect
              id="search-anchor"
              value={anchorPlaceId}
              onValueChange={setAnchorPlaceId}
              icon={<MapPin className="h-3.5 w-3.5 text-[#102c26]" />}
              className="border-0 bg-transparent shadow-none h-7 px-2 text-xs font-bold focus-visible:ring-0"
              options={BENGALURU_ANCHORS.map((a) => ({
                value: a.placeId,
                label: a.shortName,
                description: a.label,
                badge: a.category.replace("-", " "),
              }))}
            />
          </div>

          {/* Mode inset capsule */}
          <div className="col-span-1 lg:w-40 rounded-2xl bg-[#f5f2e9] px-2.5 py-1.5">
            <label htmlFor="search-mode" className="block px-2 text-[9px] font-bold uppercase tracking-widest text-[#5c665f]">
              Mode
            </label>
            <StyledSelect
              id="search-mode"
              value={mode}
              onValueChange={(v) => setMode(v as TransportMode)}
              icon={<TrainFront className="h-3.5 w-3.5 text-[#102c26]" />}
              className="border-0 bg-transparent shadow-none h-7 px-2 text-xs font-bold focus-visible:ring-0"
              options={(Object.keys(TRANSPORT_MODE_LABELS) as TransportMode[]).map((m) => ({
                value: m,
                label: TRANSPORT_MODE_LABELS[m],
              }))}
            />
          </div>

          {/* Max Budget inset capsule */}
          <div className="col-span-1 lg:w-32 rounded-2xl bg-[#f5f2e9] px-3.5 py-1.5">
            <label htmlFor="search-budget" className="block text-[9px] font-bold uppercase tracking-widest text-[#5c665f]">
              Max Cost (₹)
            </label>
            <input
              id="search-budget"
              type="number"
              min={5000}
              step={1000}
              placeholder="Any"
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              className="h-7 w-full bg-transparent text-xs font-bold text-[#102c26] placeholder:text-[#7c857f] focus:outline-none tabular-nums"
            />
          </div>

          {/* Max Commute inset capsule */}
          <div className="col-span-1 lg:w-24 rounded-2xl bg-[#f5f2e9] px-3.5 py-1.5">
            <label htmlFor="search-commute" className="block text-[9px] font-bold uppercase tracking-widest text-[#5c665f]">
              Max Min
            </label>
            <input
              id="search-commute"
              type="number"
              min={5}
              max={180}
              value={maxCommuteMinutes}
              onChange={(e) => setMaxCommuteMinutes(e.target.value)}
              className="h-7 w-full bg-transparent text-xs font-bold text-[#102c26] focus:outline-none tabular-nums"
            />
          </div>

          {/* Days / Month inset capsule */}
          <div className="col-span-1 lg:w-20 rounded-2xl bg-[#f5f2e9] px-3.5 py-1.5">
            <label htmlFor="search-days" className="block text-[9px] font-bold uppercase tracking-widest text-[#5c665f]">
              Days/Mo
            </label>
            <input
              id="search-days"
              type="number"
              min={1}
              max={31}
              value={commutingDays}
              onChange={(e) => setCommutingDays(e.target.value)}
              className="h-7 w-full bg-transparent text-xs font-bold text-[#102c26] focus:outline-none tabular-nums"
            />
          </div>

          {/* Actions */}
          <div className="col-span-2 flex items-center gap-2 lg:shrink-0">
            <Button
              variant={showFiltersMobile ? "default" : "outline"}
              className="flex-1 lg:flex-none h-11"
              onClick={() => setShowFiltersMobile((v) => !v)}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
              {selectedBhk.length + selectedFurnishing.length + selectedAmenities.length > 0 && (
                <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#d8f36a] px-1.5 text-[10px] font-extrabold text-[#102c26]">
                  {selectedBhk.length + selectedFurnishing.length + selectedAmenities.length}
                </span>
              )}
            </Button>
            <Button
              variant="lime"
              className="flex-1 lg:flex-none h-11"
              onClick={handleSaveSearch}
              title="Save search preset"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              Save
            </Button>
          </div>
        </div>

        {/* Expandable filter chips */}
        {showFiltersMobile && (
          <div className="pt-3 border-t border-[#dfd8c7] grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label>BHK Configuration</Label>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleBhk(b)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                      selectedBhk.includes(b)
                        ? "bg-[#102c26] text-white border-[#102c26]"
                        : "bg-white text-[#334155] border-[#d5cdba] hover:bg-[#ebe6d8]"
                    }`}
                  >
                    {b} BHK
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Furnishing</Label>
              <div className="flex flex-wrap gap-1.5">
                {(["unfurnished", "semi-furnished", "fully-furnished"] as FurnishingType[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => toggleFurnishing(f)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium capitalize cursor-pointer transition-colors ${
                      selectedFurnishing.includes(f)
                        ? "bg-[#102c26] text-white border-[#102c26]"
                        : "bg-white text-[#334155] border-[#d5cdba] hover:bg-[#ebe6d8]"
                    }`}
                  >
                    {f.replace("-", " ")}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Options</Label>
              <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeOverBudget}
                  onChange={(e) => setIncludeOverBudget(e.target.checked)}
                  className="rounded border-[#d5cdba] accent-[#102c26]"
                />
                Include over-budget / over-commute alternatives
              </label>
            </div>

            <div className="md:col-span-3 space-y-2">
              <Label>Must-have Amenities</Label>
              <div className="flex flex-wrap gap-1.5">
                {PROPERTY_AMENITIES.slice(0, 10).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAmenity(a)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                      selectedAmenities.includes(a)
                        ? "bg-[#102c26] text-white border-[#102c26]"
                        : "bg-[#f5f2e9] text-[#334155] border-[#dfd8c7] hover:bg-[#ebe6d8]"
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Results header strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-lg font-bold text-[#102c26]">
            {data.eligibleCount} {data.eligibleCount === 1 ? "home" : "homes"} match
          </h1>
          <Badge variant={data.routeMode === "google_maps_live" ? "success" : "amber"}>
            {data.routeMode === "google_maps_live" ? "Live Google Maps Routes" : "Demo Mode • Estimated Routes & Fares"}
          </Badge>
          {data.dataSource === "demo_fallback" && (
            <Badge variant="muted">Read-only Demo Catalog</Badge>
          )}
          <span className="text-xs text-[#5c665f] tabular-nums">{data.latencyMs}ms</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {compareIds.length >= 2 && (
            <Button asChild size="sm" variant="navy">
              <Link href={`/compare?ids=${compareIds.join(",")}&anchor=${anchorPlaceId}&mode=${mode}`}>
                <GitCompareArrows className="h-3.5 w-3.5" />
                Compare {compareIds.length}
              </Link>
            </Button>
          )}
          <Button asChild size="sm" variant="outline">
            <Link href={`/renter/ai?anchor=${anchorPlaceId}&mode=${mode}`}>
              <Sparkles className="h-3.5 w-3.5 text-[#102c26]" />
              Ask TrueStay AI
            </Link>
          </Button>
          <div className="w-48">
            <StyledSelect
              aria-label="Sort results"
              variant="compact"
              value={sortBy}
              onValueChange={(v) => setSortBy(v as typeof sortBy)}
              options={[
                { value: "best_value", label: "Sort: Best Value" },
                { value: "true_cost", label: "Sort: Lowest True Cost" },
                { value: "rent", label: "Sort: Lowest Rent" },
                { value: "commute", label: "Sort: Shortest Commute" },
              ]}
            />
          </div>
          <Button size="sm" variant={showMap ? "default" : "outline"} onClick={() => setShowMap((v) => !v)}>
            <MapIcon className="h-3.5 w-3.5" />
            {showMap ? "Hide Map" : "Show Map"}
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-[#fecaca] bg-[#fef2f2] p-4 flex items-center justify-between">
          <p className="text-sm text-[#991b1b]">{error}</p>
          <Button size="sm" variant="outline" onClick={() => runSearch(page, false)}>
            Retry
          </Button>
        </Card>
      )}

      {/* Split View */}
      <div className={`grid gap-5 ${showMap ? "lg:grid-cols-[1.28fr_0.92fr]" : "grid-cols-1"}`}>
        <div className="space-y-3.5">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-44 w-full rounded-xl" />
            ))
          ) : data.items.length === 0 ? (
            <Card className="p-8 text-center space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#102c26]">
                No homes matched all constraints
              </h3>
              <p className="text-sm text-[#5c665f] max-w-md mx-auto">
                Try increasing your True Monthly Cost budget, extending max commute minutes, or switching transport mode.
              </p>
              <div className="flex justify-center gap-2">
                <Button size="sm" onClick={() => setIncludeOverBudget(true)}>
                  Show Alternatives
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setMaxBudget("");
                    setMaxCommuteMinutes("90");
                    setSelectedBhk([]);
                    setSelectedFurnishing([]);
                    setSelectedAmenities([]);
                  }}
                >
                  Reset Filters
                </Button>
              </div>
            </Card>
          ) : (
            data.items.map((item) => (
              <PropertyCard
                key={item.property._id}
                item={item}
                anchorPlaceId={data.anchor.placeId}
                highlighted={highlightedId === item.property._id}
                onHover={setHighlightedId}
              />
            ))
          )}

          {/* Pagination */}
          {data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-3">
              <Button size="sm" variant="outline" disabled={page <= 1 || loading} onClick={() => runSearch(page - 1, false)}>
                Previous
              </Button>
              <span className="text-xs font-medium text-[#5c665f] px-2">
                Page {page} of {data.totalPages}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= data.totalPages || loading}
                onClick={() => runSearch(page + 1, false)}
              >
                Next
              </Button>
            </div>
          )}
        </div>

        {showMap && (
          <div className="block lg:sticky lg:top-20 self-start order-first lg:order-last">
            <InteractiveBengaluruMap
              items={data.items}
              anchor={data.anchor}
              highlightedId={highlightedId}
              onSelectProperty={(id) => setHighlightedId(id)}
              heightClass="h-[360px] lg:h-[calc(100vh-140px)] lg:min-h-[460px] lg:max-h-[640px]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
