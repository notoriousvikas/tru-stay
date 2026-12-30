"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Compass,
  GitCompareArrows,
  MapPin,
  Maximize2,
  Search,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { BENGALURU_ANCHORS, TRANSPORT_MODE_LABELS } from "@/lib/constants";
import type { OrchestratorResponse } from "@/lib/ai/orchestrator/orchestrator";
import { ActivityTimeline } from "@/components/ai/activity-timeline";
import { Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatINR, formatMinutes } from "@/lib/utils";
import { toast } from "sonner";

interface DrawerTurn {
  id: number;
  role: "user" | "assistant";
  text: string;
  data?: OrchestratorResponse;
}

const QUICK_PROMPTS = [
  "1BHK near Whitefield under ₹20,000 including metro",
  "Compare bike vs metro near RMZ Ecospace",
  "Homes within 25 min of Christ University",
];

export function FloatingAIDrawer() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<DrawerTurn[]>([]);
  const counter = useRef(0);

  // Don't float duplicate launcher on the full-screen AI page itself
  if (pathname?.startsWith("/renter/ai")) return null;

  async function ask(text: string) {
    const clean = text.trim();
    if (!clean || loading) return;
    setInput("");
    counter.current += 1;
    setTurns((prev) => [...prev, { id: counter.current, role: "user", text: clean }]);
    setLoading(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: clean,
          anchorPlaceId: BENGALURU_ANCHORS[0]!.placeId,
          mode: "metro",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "AI assistant error");
        return;
      }
      const data = json as OrchestratorResponse;
      counter.current += 1;
      setTurns((prev) => [
        ...prev,
        { id: counter.current, role: "assistant", text: data.explanation, data },
      ]);
    } catch {
      toast.error("Could not reach tru-stay AI.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* Hover-expanding floating AI launcher — opens sidebar IN-PAGE only */}
      <motion.button
        type="button"
        onClick={() => setOpen(true)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        initial={false}
        animate={{
          scale: hovered ? 1.04 : 1,
          paddingLeft: hovered ? 18 : 0,
          paddingRight: hovered ? 12 : 0,
        }}
        transition={{ type: "spring", stiffness: 420, damping: 28 }}
        aria-label="Open tru-stay AI sidebar"
        className="animate-pulse-lime fixed bottom-5 right-5 z-40 inline-flex h-12 min-w-[48px] items-center justify-end gap-2.5 overflow-hidden rounded-full border border-[#d8f36a]/60 bg-[#102c26] text-white shadow-[0_14px_36px_rgba(16,44,38,0.38)] cursor-pointer origin-right"
      >
        <AnimatePresence initial={false}>
          {hovered && (
            <motion.span
              key="ai-label"
              initial={{ opacity: 0, width: 0, x: 8 }}
              animate={{ opacity: 1, width: "auto", x: 0 }}
              exit={{ opacity: 0, width: 0, x: 8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="whitespace-nowrap overflow-hidden text-xs font-bold tracking-wide text-[#f5f2e9] flex items-center gap-1.5"
            >
              Ask <span className="text-[#d8f36a]">tru-stay AI</span>
            </motion.span>
          )}
        </AnimatePresence>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[#d8f36a]">
          <Sparkles className="h-5 w-5" />
        </span>
      </motion.button>

      {/* In-page slide-over sidebar (desktop) / full-screen sheet (mobile) */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-50 bg-[#102c26]/45 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 320 }}
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-[#f5f2e9] shadow-2xl border-l border-[#dfd8c7]"
              role="dialog"
              aria-label="tru-stay AI Sidebar"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 bg-[#102c26] text-white">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d8f36a] text-[#102c26]">
                    <Sparkles className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <div className="font-display text-base font-bold leading-none">
                      tru-stay AI
                    </div>
                    <div className="text-[11px] text-[#c7d3cc] mt-0.5">
                      Ask & jump anywhere without leaving
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Link
                    href="/renter/ai"
                    onClick={() => setOpen(false)}
                    title="Open full AI workspace"
                    className="inline-flex items-center gap-1 rounded-full border border-white/20 px-2.5 py-1 text-[11px] font-medium hover:bg-white/10 transition-colors"
                  >
                    <Maximize2 className="h-3 w-3" />
                    Full
                  </Link>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close AI sidebar"
                    className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>
              </div>

              {/* Quick Navigation Redirects inside sidebar */}
              <div className="px-4 py-2.5 border-b border-white/60 bg-white/72 backdrop-blur-md flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {[
                  { href: "/search", label: "Search", icon: Search },
                  { href: "/compare", label: "Compare", icon: GitCompareArrows },
                  { href: "/areas", label: "Areas", icon: Compass },
                  { href: "/pricing", label: "Plans", icon: MapPin },
                ].map((nav) => {
                  const Icon = nav.icon;
                  return (
                    <Link
                      key={nav.href}
                      href={nav.href}
                      onClick={() => setOpen(false)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#dfd8c7] bg-[#f5f2e9] px-3 py-1 text-[11px] font-semibold text-[#102c26] hover:bg-[#d8f36a] hover:border-[#d8f36a] transition-colors"
                    >
                      <Icon className="h-3 w-3" />
                      {nav.label}
                    </Link>
                  );
                })}
              </div>

              {/* Messages & Suggestions */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {turns.length === 0 && (
                  <div className="space-y-4">
                    <div className="rounded-2xl glass-surface p-4 space-y-2">
                      <p className="font-display text-sm font-bold text-[#102c26]">
                        Find & compare homes right from this sidebar.
                      </p>
                      <p className="text-xs text-[#5c665f] leading-relaxed">
                        I query verified Bengaluru listings, calculate real monthly commute expenses,
                        and give you direct links to open, compare, or message owners.
                      </p>
                    </div>
                    <div className="space-y-2">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-[#5c665f]">
                        Quick Prompts
                      </div>
                      {QUICK_PROMPTS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => ask(q)}
                          className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#dfd8c7] bg-white px-3.5 py-2.5 text-left text-xs font-medium text-[#102c26] hover:border-[#102c26] hover:bg-[#e6eee9]/50 transition-colors cursor-pointer"
                        >
                          <span>{q}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#5c665f]" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {turns.map((turn) => (
                  <div
                    key={turn.id}
                    className={`flex ${turn.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {turn.role === "user" ? (
                      <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#102c26] px-3.5 py-2.5 text-xs text-white leading-relaxed">
                        {turn.text}
                      </div>
                    ) : (
                      <div className="w-full space-y-2.5">
                        {turn.data && <ActivityTimeline steps={turn.data.timeline} />}
                        <div className="rounded-2xl border border-[#e3dccb] bg-white p-3.5 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-display text-xs font-bold text-[#102c26]">
                              {turn.data?.headline}
                            </div>
                            <Badge variant={turn.data?.aiEngine === "grok_live" ? "lime" : "muted"} className="text-[10px]">
                              {turn.data?.aiEngine === "grok_live" ? "AI Live" : "Fallback"}
                            </Badge>
                          </div>
                          <p className="text-xs text-[#3a443e] leading-relaxed">{turn.text}</p>
                          {turn.data?.scenarioComparison && (
                            <div className="rounded-lg bg-[#e6eee9] px-2.5 py-1.5 text-[11px] font-medium text-[#102c26]">
                              {TRANSPORT_MODE_LABELS[turn.data.scenarioComparison.fromMode]} →{" "}
                              {TRANSPORT_MODE_LABELS[turn.data.scenarioComparison.toMode]}:{" "}
                              {turn.data.scenarioComparison.avgMonthlySavings >= 0
                                ? `Save ~${formatINR(turn.data.scenarioComparison.avgMonthlySavings)}/mo`
                                : `+${formatINR(Math.abs(turn.data.scenarioComparison.avgMonthlySavings))}/mo`}
                            </div>
                          )}
                          {turn.data && turn.data.results.length >= 2 && (
                            <Link
                              href={`/compare?ids=${turn.data.results.slice(0, 3).map((r) => r.property._id).join(",")}&anchor=${turn.data.appliedFilters.anchor.placeId}&mode=${turn.data.appliedFilters.mode}`}
                              onClick={() => setOpen(false)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#102c26] underline underline-offset-2 hover:text-[#1a4037]"
                            >
                              <GitCompareArrows className="h-3 w-3" />
                              Compare top {Math.min(3, turn.data.results.length)} matches
                            </Link>
                          )}
                        </div>
                        {turn.data &&
                          turn.data.results.slice(0, 3).map((r) => (
                            <Link
                              key={r.property._id}
                              href={`/properties/${r.property._id}?anchor=${turn.data!.appliedFilters.anchor.placeId}&mode=${turn.data!.appliedFilters.mode}`}
                              onClick={() => setOpen(false)}
                              className="flex gap-2.5 rounded-xl border border-[#e3dccb] bg-white p-2 hover:border-[#102c26] transition-colors"
                            >
                              <div className="relative h-14 w-16 rounded-lg overflow-hidden shrink-0 bg-[#ebe6d8]">
                                <Image
                                  src={r.property.images[0]?.url || "/images/properties/living-modern-1.jpg"}
                                  alt={r.property.title}
                                  fill
                                  sizes="64px"
                                  className="object-cover"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold text-[#102c26] truncate">
                                  {r.property.title}
                                </div>
                                <div className="text-[10px] text-[#5c665f]">
                                  {r.property.locality} · {r.property.bhk} BHK
                                </div>
                                <div className="mt-0.5 flex items-center justify-between text-[11px]">
                                  <span className="font-extrabold text-[#102c26] tabular-nums">
                                    {formatINR(r.cost.trueMonthlyCost)}/mo
                                  </span>
                                  <span className="font-semibold text-[#c88b52]">
                                    {formatMinutes(r.commute.durationMinutes)}
                                  </span>
                                </div>
                              </div>
                            </Link>
                          ))}
                      </div>
                    )}
                  </div>
                ))}

                {loading && (
                  <div className="rounded-xl bg-white border border-[#e3dccb] px-3.5 py-2.5 text-xs text-[#5c665f] animate-pulse">
                    Running search, commute, cost & ranking agents...
                  </div>
                )}
              </div>

              {/* Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void ask(input);
                }}
                className="p-3 border-t border-[#dfd8c7] bg-white flex gap-2"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about budget, commute, or locality..."
                  disabled={loading}
                  className="flex-1 min-w-0 rounded-full bg-[#f5f2e9] px-4 py-2 text-xs text-[#202824] placeholder:text-[#7c857f] focus:outline-none focus:ring-2 focus:ring-[#102c26]"
                />
                <Button
                  type="submit"
                  size="icon"
                  variant="lime"
                  disabled={loading || !input.trim()}
                  aria-label="Send"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
