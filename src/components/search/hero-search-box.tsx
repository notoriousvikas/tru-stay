"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, IndianRupee, MapPin, Sparkles, TrainFront } from "lucide-react";
import { BENGALURU_ANCHORS, TRANSPORT_MODE_LABELS, type TransportMode } from "@/lib/constants";
import { StyledSelect } from "@/components/ui/select";

export function HeroSearchBox() {
  const router = useRouter();
  const [query, setQuery] = useState(BENGALURU_ANCHORS[0]!.shortName);
  const [selectedPlaceId, setSelectedPlaceId] = useState(BENGALURU_ANCHORS[0]!.placeId);
  const [showDropdown, setShowDropdown] = useState(false);
  const [budget, setBudget] = useState("25000");
  const [mode, setMode] = useState<TransportMode>("metro");

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return BENGALURU_ANCHORS.slice(0, 6);
    return BENGALURU_ANCHORS.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.shortName.toLowerCase().includes(q) ||
        a.locality.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [query]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set("anchor", selectedPlaceId);
    if (budget && Number(budget) >= 5000) params.set("maxBudget", budget);
    params.set("mode", mode);
    router.push(`/search?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full rounded-[24px] border border-white/25 bg-[#102c26]/65 backdrop-blur-xl p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.35)]"
    >
      <div className="grid gap-2 md:grid-cols-[1.65fr_0.95fr_0.95fr_auto_auto] items-center">
        {/* Workplace / College autocomplete */}
        <div className="relative">
          <label htmlFor="hero-anchor" className="block px-3.5 pt-1 text-[10px] font-bold uppercase tracking-widest text-[#d8f36a]">
            Workplace or College
          </label>
          <div className="flex items-center gap-2 rounded-2xl px-3.5 pb-1.5 pt-0.5">
            <MapPin className="h-4 w-4 text-white/80 shrink-0" />
            <input
              id="hero-anchor"
              type="text"
              value={query}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 160)}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowDropdown(true);
              }}
              placeholder="e.g. Manyata, ITPL, Christ Univ..."
              className="w-full bg-transparent text-sm font-semibold text-white placeholder:text-white/55 focus:outline-none"
            />
          </div>
          {showDropdown && suggestions.length > 0 && (
            <ul
              role="listbox"
              className="absolute left-0 right-0 bottom-[calc(100%+10px)] md:bottom-auto md:top-[calc(100%+10px)] z-50 max-h-64 overflow-auto rounded-2xl border border-[#dfd8c7] bg-white py-1.5 shadow-2xl"
            >
              {suggestions.map((a) => (
                <li key={a.placeId}>
                  <button
                    type="button"
                    onMouseDown={() => {
                      setQuery(a.shortName);
                      setSelectedPlaceId(a.placeId);
                      setShowDropdown(false);
                    }}
                    className="flex w-full items-start justify-between gap-2 px-3.5 py-2.5 text-left text-sm hover:bg-[#e6eee9] cursor-pointer"
                  >
                    <div>
                      <div className="font-semibold text-[#102c26]">{a.shortName}</div>
                      <div className="text-xs text-[#5c665f] line-clamp-1">{a.label}</div>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wide text-[#102c26] bg-[#d8f36a] px-2 py-0.5 rounded-full capitalize shrink-0">
                      {a.category.replace("-", " ")}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Monthly True Budget */}
        <div className="md:border-l md:border-white/15 px-3.5 py-1">
          <label htmlFor="hero-budget" className="block text-[10px] font-bold uppercase tracking-widest text-[#d8f36a]">
            Monthly Budget
          </label>
          <div className="pt-0.5">
            <StyledSelect
              id="hero-budget"
              variant="hero"
              value={budget}
              onValueChange={setBudget}
              icon={<IndianRupee className="h-3.5 w-3.5 text-white/80" />}
              options={[
                { value: "18000", label: "Under ₹18,000" },
                { value: "22000", label: "Under ₹22,000" },
                { value: "25000", label: "Under ₹25,000" },
                { value: "32000", label: "Under ₹32,000" },
                { value: "45000", label: "Under ₹45,000" },
                { value: "75000", label: "Any budget" },
              ]}
            />
          </div>
        </div>

        {/* Transport mode */}
        <div className="md:border-l md:border-white/15 px-3.5 py-1">
          <label htmlFor="hero-mode" className="block text-[10px] font-bold uppercase tracking-widest text-[#d8f36a]">
            Transport Mode
          </label>
          <div className="pt-0.5">
            <StyledSelect
              id="hero-mode"
              variant="hero"
              value={mode}
              onValueChange={(v) => setMode(v as TransportMode)}
              icon={<TrainFront className="h-3.5 w-3.5 text-white/80" />}
              options={(Object.keys(TRANSPORT_MODE_LABELS) as TransportMode[]).map((m) => ({
                value: m,
                label: TRANSPORT_MODE_LABELS[m],
              }))}
            />
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#d8f36a] px-6 text-sm font-bold text-[#102c26] hover:bg-[#cbe952] transition-all cursor-pointer shadow-md"
        >
          Search Homes
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#102c26] text-[#d8f36a]">
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </button>

        <Link
          href={`/renter/ai?anchor=${selectedPlaceId}&mode=${mode}`}
          className="inline-flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/20 transition-all whitespace-nowrap"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#d8f36a]" />
          Ask AI
        </Link>
      </div>
    </form>
  );
}
