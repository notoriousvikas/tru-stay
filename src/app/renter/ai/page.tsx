"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BookmarkPlus,
  Clock,
  IndianRupee,
  MapPin,
  RotateCcw,
  Send,
  Sparkles,
  TrainFront,
  TrendingDown,
  User,
} from "lucide-react";
import { BENGALURU_ANCHORS, TRANSPORT_MODE_LABELS, type TransportMode } from "@/lib/constants";
import type { OrchestratorResponse } from "@/lib/ai/orchestrator/orchestrator";
import { ActivityTimeline } from "@/components/ai/activity-timeline";
import { Badge, Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StyledSelect } from "@/components/ui/select";
import { formatINR, formatMinutes } from "@/lib/utils";
import { toast } from "sonner";

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  data?: OrchestratorResponse;
}

const SAMPLE_PROMPTS = [
  {
    icon: IndianRupee,
    label: "Budget search",
    text: "Find a 1BHK near my office in Whitefield under ₹20,000 including travel.",
  },
  {
    icon: Clock,
    label: "Commute cap",
    text: "Show me homes within 30 minutes of Christ University.",
  },
  {
    icon: TrainFront,
    label: "Mode comparison",
    text: "What happens if I travel by metro instead of a bike near RMZ Ecospace?",
  },
  {
    icon: TrendingDown,
    label: "Smart alternative",
    text: "Find an alternative near Electronic City that saves money without increasing commute.",
  },
];

export default function TrueStayAIPage() {
  const [anchorPlaceId, setAnchorPlaceId] = useState(BENGALURU_ANCHORS[0]!.placeId);
  const [mode, setMode] = useState<TransportMode>("metro");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const idCounter = useRef(0);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (turns.length > 0 || loading) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [turns.length, loading]);

  async function sendMessage(text: string) {
    const clean = text.trim();
    if (!clean || loading) return;

    setInput("");
    idCounter.current += 1;
    const userTurn: ChatTurn = { id: `u-${idCounter.current}`, role: "user", text: clean };
    setTurns((prev) => [...prev, userTurn]);
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: clean,
          conversationId,
          history: turns.slice(-4).map((t) => ({ role: t.role, content: t.text.slice(0, 500) })),
          anchorPlaceId,
          mode,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "AI request failed.");
        return;
      }
      if (json.conversationId) setConversationId(json.conversationId);
      const data = json as OrchestratorResponse;
      idCounter.current += 1;
      setTurns((prev) => [
        ...prev,
        {
          id: `a-${idCounter.current}`,
          role: "assistant",
          text: `${data.headline}\n\n${data.explanation}`,
          data,
        },
      ]);
    } catch {
      toast.error("Network error while contacting TrueStay AI.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmSaveSearch(payload: Record<string, unknown>) {
    const res = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "confirm save search",
        confirmAction: { type: "save_search", payload },
      }),
    });
    const d = await res.json();
    if (res.ok) toast.success(d.message || "Search saved!");
    else toast.error(d.error || "Sign in to save searches.");
  }

  function resetChat() {
    setTurns([]);
    setConversationId(undefined);
    setInput("");
  }

  return (
    <div className="flex flex-col min-h-[calc(100vh-4rem)] max-w-4xl w-full mx-auto min-w-0">
      {/* Compact Header Toolbar — wraps cleanly, zero overflow */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#dfd8c7]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#102c26] text-[#d8f36a] shrink-0">
              <Sparkles className="h-4 w-4" />
            </span>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#102c26] truncate">
              AI Assistant
            </h1>
            <Badge variant="lime" className="hidden sm:inline-flex text-[10px]">
              Multi-Agent
            </Badge>
          </div>
          <p className="text-xs text-[#5c665f] mt-1">
            Grounded in verified listings, commute routes & deterministic cost math.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-40 sm:w-44">
            <StyledSelect
              aria-label="Default AI anchor"
              variant="compact"
              value={anchorPlaceId}
              onValueChange={setAnchorPlaceId}
              icon={<MapPin className="h-3.5 w-3.5 text-[#102c26]" />}
              options={BENGALURU_ANCHORS.map((a) => ({
                value: a.placeId,
                label: a.shortName,
                description: a.label,
                badge: a.category.replace("-", " "),
              }))}
            />
          </div>
          <div className="w-44">
            <StyledSelect
              aria-label="Default AI mode"
              variant="compact"
              value={mode}
              onValueChange={(v) => setMode(v as TransportMode)}
              icon={<TrainFront className="h-3.5 w-3.5 text-[#102c26]" />}
              options={(Object.keys(TRANSPORT_MODE_LABELS) as TransportMode[]).map((m) => ({
                value: m,
                label: TRANSPORT_MODE_LABELS[m],
              }))}
            />
          </div>
          {turns.length > 0 && (
            <Button size="sm" variant="outline" onClick={resetChat} title="New chat">
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </Button>
          )}
        </div>
      </div>

      {/* Main Chat Canvas */}
      <div className="flex-1 py-6 space-y-5 min-w-0">
        {turns.length === 0 ? (
          <div className="py-6 sm:py-10 space-y-8">
            <div className="text-center max-w-xl mx-auto space-y-2.5">
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[#102c26] leading-tight">
                Where are you commuting to?
              </h2>
              <p className="text-sm text-[#5c665f] leading-relaxed">
                Ask in plain English. Every price, travel time, and recommendation card comes strictly from verified database records.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {SAMPLE_PROMPTS.map((q) => {
                const Icon = q.icon;
                return (
                  <button
                    key={q.text}
                    type="button"
                    onClick={() => sendMessage(q.text)}
                    className="group rounded-2xl border border-[#dfd8c7] bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#102c26] hover:shadow-[0_10px_28px_rgba(16,44,38,0.08)] cursor-pointer flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#102c26] bg-[#e6eee9] px-2.5 py-1 rounded-full">
                        <Icon className="h-3 w-3" />
                        {q.label}
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-[#5c665f] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#102c26]" />
                    </div>
                    <p className="text-sm font-medium text-[#202824] leading-snug">
                      &ldquo;{q.text}&rdquo;
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {turns.map((turn) => (
              <motion.div
                key={turn.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28 }}
                className={`flex gap-3 min-w-0 ${turn.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {turn.role === "assistant" && (
                  <div className="h-8 w-8 rounded-xl bg-[#102c26] text-[#d8f36a] flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`min-w-0 space-y-3 ${
                    turn.role === "user"
                      ? "max-w-[85%] bg-[#102c26] text-white rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-relaxed shadow-sm"
                      : "flex-1"
                  }`}
                >
                  {turn.role === "user" ? (
                    <p className="break-words">{turn.text}</p>
                  ) : (
                    <>
                      {turn.data && <ActivityTimeline steps={turn.data.timeline} />}

                      <Card className="p-5 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h3 className="font-display text-base font-bold text-[#102c26]">
                            {turn.data?.headline}
                          </h3>
                          <Badge variant={turn.data?.aiEngine === "grok_live" ? "lime" : "amber"}>
                            {turn.data?.aiEngine === "grok_live" ? "AI Live" : "Fallback"}
                          </Badge>
                        </div>
                        <p className="text-sm text-[#334155] leading-relaxed whitespace-pre-line">
                          {turn.data?.explanation}
                        </p>

                        {turn.data?.scenarioComparison && (
                          <div className="rounded-xl bg-[#e6eee9] border border-[#c5d6c8] px-3.5 py-2.5 text-xs text-[#102c26] font-semibold">
                            Mode Switch ({TRANSPORT_MODE_LABELS[turn.data.scenarioComparison.fromMode]} →{" "}
                            {TRANSPORT_MODE_LABELS[turn.data.scenarioComparison.toMode]}):{" "}
                            {turn.data.scenarioComparison.avgMonthlySavings >= 0
                              ? `Saves ~${formatINR(turn.data.scenarioComparison.avgMonthlySavings)}/mo`
                              : `Adds ~${formatINR(Math.abs(turn.data.scenarioComparison.avgMonthlySavings))}/mo`}{" "}
                            · {Math.abs(turn.data.scenarioComparison.avgCommuteDeltaMinutes)} min{" "}
                            {turn.data.scenarioComparison.avgCommuteDeltaMinutes >= 0 ? "longer" : "shorter"} one-way
                          </div>
                        )}

                        {turn.data?.topPickInsights && (
                          <div className="space-y-3 pt-2 border-t border-[#ebe6d8]">
                            {/* Rent Trap Warning */}
                            {turn.data.topPickInsights.rentTrapWarning && (
                              <div className="rounded-xl bg-[#f7ebde] border border-[#e5c9a8] px-3.5 py-2.5 text-xs text-[#8c5420] font-medium leading-relaxed">
                                {turn.data.topPickInsights.rentTrapWarning}
                              </div>
                            )}

                            {/* Upfront Move-In Cash Needed */}
                            <div className="rounded-xl bg-[#f5f2e9] border border-[#dfd8c7] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-[#5c665f]">
                                  Est. Move-In Cash Needed (#1 Pick)
                                </div>
                                <div className="text-[#3a443e] mt-0.5 tabular-nums">
                                  Deposit {formatINR(turn.data.topPickInsights.deposit)} + 1st month {formatINR(turn.data.topPickInsights.firstMonthTotal)}
                                </div>
                              </div>
                              <div className="font-display text-lg font-extrabold text-[#102c26] tabular-nums">
                                {formatINR(turn.data.topPickInsights.moveInCashNeeded)}
                              </div>
                            </div>

                            {/* 4-Mode Comparison Matrix for #1 Pick */}
                            <div className="space-y-1.5">
                              <div className="text-[10px] font-bold uppercase tracking-wider text-[#5c665f]">
                                Compare Transport Modes (#1 Pick)
                              </div>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {turn.data.topPickInsights.modeBreakdown.map((mb) => {
                                  const isActiveMode = mb.mode === turn.data!.appliedFilters.mode;
                                  return (
                                    <div
                                      key={mb.mode}
                                      className={`rounded-xl border p-2.5 text-xs ${
                                        isActiveMode
                                          ? "border-[#102c26] bg-[#102c26] text-white"
                                          : "border-[#dfd8c7] bg-white text-[#202824]"
                                      }`}
                                    >
                                      <div className={`text-[10px] font-bold uppercase tracking-wide ${isActiveMode ? "text-[#d8f36a]" : "text-[#5c665f]"}`}>
                                        {mb.label}
                                      </div>
                                      <div className="font-display text-sm font-extrabold tabular-nums mt-0.5">
                                        {formatINR(mb.trueMonthlyCost)}
                                      </div>
                                      <div className={`text-[10px] ${isActiveMode ? "text-white/80" : "text-[#5c665f]"}`}>
                                        {mb.oneWayMinutes}m · {formatINR(mb.monthlyTransportCost)}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        )}

                        {turn.data && turn.data.tradeOffs.length > 0 && (
                          <ul className="list-disc pl-5 text-xs text-[#5c665f] space-y-1">
                            {turn.data.tradeOffs.map((t, i) => <li key={i}>{t}</li>)}
                          </ul>
                        )}

                        {/* Smart Contextual Follow-Up Chips */}
                        {turn.data?.followUpChips && turn.data.followUpChips.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {turn.data.followUpChips.map((chip) => (
                              <button
                                key={chip}
                                type="button"
                                onClick={() => sendMessage(chip)}
                                className="rounded-full border border-[#d5cdba] bg-[#f5f2e9] px-3 py-1 text-[11px] font-semibold text-[#102c26] hover:bg-[#d8f36a] hover:border-[#d8f36a] transition-colors cursor-pointer"
                              >
                                {chip}
                              </button>
                            ))}
                          </div>
                        )}

                        {turn.data?.pendingConfirmation && (
                          <div className="rounded-xl border border-[#f5d08a] bg-[#f7ebde]/70 p-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-medium text-[#8c5420]">
                              {turn.data.pendingConfirmation.label}
                            </span>
                            <Button
                              size="sm"
                              onClick={() => handleConfirmSaveSearch(turn.data!.pendingConfirmation!.payload)}
                            >
                              <BookmarkPlus className="h-3.5 w-3.5" />
                              Confirm & Save
                            </Button>
                          </div>
                        )}
                      </Card>

                      {turn.data && turn.data.results.length > 0 && (
                        <div className="grid gap-3 sm:grid-cols-2">
                          {turn.data.results.slice(0, 4).map((r) => (
                            <Link
                              key={r.property._id}
                              href={`/properties/${r.property._id}?anchor=${turn.data!.appliedFilters.anchor.placeId}&mode=${turn.data!.appliedFilters.mode}`}
                              className="block group"
                            >
                              <Card className="overflow-hidden flex h-28 hover:border-[#102c26] transition-colors">
                                <div className="relative w-24 sm:w-28 shrink-0 bg-[#ebe6d8]">
                                  <Image
                                    src={r.property.images[0]?.url || "/images/properties/living-modern-1.jpg"}
                                    alt={r.property.title}
                                    fill
                                    sizes="112px"
                                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                </div>
                                <div className="p-3 flex flex-1 flex-col justify-between min-w-0">
                                  <div>
                                    <div className="font-display text-xs font-bold text-[#102c26] truncate">
                                      {r.property.title}
                                    </div>
                                    <div className="text-[11px] text-[#5c665f]">
                                      {r.property.locality} · {r.property.bhk}BHK
                                    </div>
                                  </div>
                                  <div className="flex items-end justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="font-display text-sm font-extrabold text-[#102c26] tabular-nums">
                                        {formatINR(r.cost.trueMonthlyCost)}/mo
                                      </div>
                                      <div className="text-[10px] text-[#5c665f]">
                                        Rent {formatINR(r.property.rent)}
                                      </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                      <Badge variant="lime" className="text-[10px] px-1.5">
                                        {r.score.totalScore}
                                      </Badge>
                                      <div className="text-[10px] text-[#8c5420] font-semibold mt-0.5">
                                        {formatMinutes(r.commute.durationMinutes)}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </Card>
                            </Link>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>

                {turn.role === "user" && (
                  <div className="h-8 w-8 rounded-full bg-[#ebe6d8] text-[#102c26] flex items-center justify-center shrink-0 mt-0.5">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </motion.div>
            ))}

            {loading && (
              <div className="flex gap-3 items-center">
                <div className="h-8 w-8 rounded-xl bg-[#102c26] text-[#d8f36a] flex items-center justify-center shrink-0 animate-pulse">
                  <Sparkles className="h-4 w-4" />
                </div>
                <Card className="px-4 py-3 text-xs font-medium text-[#5c665f] animate-pulse">
                  Running Search → Commute → Cost → Ranking → Recommendation agents...
                </Card>
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Bottom Docked Composer — always fits cleanly inside viewport */}
      <div className="sticky bottom-4 pt-2 z-20">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="flex items-center gap-2 rounded-full border border-[#d5cdba] bg-white pl-5 pr-2 py-2 shadow-[0_14px_38px_rgba(16,44,38,0.12)] focus-within:border-[#102c26] transition-colors"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask e.g. 'Find a 1BHK near ITPL under ₹20,000 including metro'"
            disabled={loading}
            className="min-w-0 flex-1 bg-transparent text-sm text-[#202824] placeholder:text-[#7c857f] focus:outline-none"
          />
          <Button
            type="submit"
            variant="lime"
            size="default"
            disabled={loading || !input.trim()}
            className="shrink-0"
          >
            <Send className="h-4 w-4" />
            Ask
          </Button>
        </form>
        <p className="text-center text-[10px] text-[#5c665f] mt-2">
          Powered by verified database records · Deterministic True Monthly Cost calculations
        </p>
      </div>
    </div>
  );
}
