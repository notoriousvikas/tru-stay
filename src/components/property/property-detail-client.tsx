"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Bookmark,
  Check,
  Clock,
  Expand,
  GitCompareArrows,
  Info,
  Lock,
  MapPin,
  MessageSquare,
  Navigation,
  Share2,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { BENGALURU_ANCHORS, TRANSPORT_MODE_LABELS, type TransportMode } from "@/lib/constants";
import type { CommuteEstimate, PropertyDTO, RankedPropertyResult, TrueCostBreakdown, ValueScoreResult } from "@/lib/types";
import { useAppContext } from "@/components/providers/auth-context";
import { Badge, Card, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { StyledSelect } from "@/components/ui/select";
import { AnimatedScoreBar } from "@/components/motion/scroll-effects";
import { TiltCard3D } from "@/components/motion/tilt-3d";
import { formatHours, formatINR, formatKm, formatMinutes, formatTimestamp } from "@/lib/utils";
import { toast } from "sonner";

const InteractiveBengaluruMap = dynamic(
  () => import("@/components/maps/bengaluru-map").then((m) => m.InteractiveBengaluruMap),
  { ssr: false, loading: () => <Skeleton className="h-72 w-full" /> }
);

interface Props {
  property: PropertyDTO;
  initialAnchorId: string;
  initialMode: TransportMode;
  initialCommute: CommuteEstimate;
  initialCost: TrueCostBreakdown;
  initialScore: ValueScoreResult;
  similar: RankedPropertyResult[];
}

export function PropertyDetailClient({
  property,
  initialAnchorId,
  initialMode,
  initialCommute,
  initialCost,
  initialScore,
  similar,
}: Props) {
  const router = useRouter();
  const { user, savedIds, toggleSave, compareIds, toggleCompare } = useAppContext();
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [chatStarting, setChatStarting] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [anchorId, setAnchorId] = useState(initialAnchorId);
  const [mode, setMode] = useState<TransportMode>(initialMode);
  const [commutingDays, setCommutingDays] = useState(String(initialCost.commutingDaysPerMonth));
  const [fuelPrice, setFuelPrice] = useState("103");
  const [dailyTolls, setDailyTolls] = useState("0");

  const [commute, setCommute] = useState<CommuteEstimate>(initialCommute);
  const [cost, setCost] = useState<TrueCostBreakdown>(initialCost);
  const [score, setScore] = useState<ValueScoreResult>(initialScore);
  const [recalcLoading, setRecalcLoading] = useState(false);

  const [aiText, setAiText] = useState<{ headline: string; explanation: string; tradeOffs: string[]; usedGrok: boolean } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const anchorPreset = BENGALURU_ANCHORS.find((a) => a.placeId === anchorId) ?? BENGALURU_ANCHORS[0]!;
  const isSaved = savedIds.has(property._id);
  const isCompared = compareIds.includes(property._id);

  // Recalculate route + cost when scenario inputs change
  useEffect(() => {
    const isInitial =
      anchorId === initialAnchorId &&
      mode === initialMode &&
      Number(commutingDays) === initialCost.commutingDaysPerMonth &&
      Number(fuelPrice) === 103 &&
      Number(dailyTolls) === 0;
    if (isInitial) return;

    const timer = setTimeout(async () => {
      setRecalcLoading(true);
      try {
        const routeRes = await fetch("/api/commute/route", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            propertyId: property._id,
            anchor: {
              placeId: anchorPreset.placeId,
              label: anchorPreset.label,
              lat: anchorPreset.lat,
              lng: anchorPreset.lng,
            },
            mode,
          }),
        });
        const rd = await routeRes.json();
        const nextCommute: CommuteEstimate = rd.route ?? commute;
        setCommute(nextCommute);

        const costRes = await fetch("/api/cost/calculate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rent: property.rent,
            maintenance: property.maintenance,
            parkingFee: property.parkingFee,
            deposit: property.deposit,
            distanceKm: nextCommute.distanceKm,
            durationMinutes: nextCommute.durationMinutes,
            mode,
            isRouteEstimated: nextCommute.isEstimated,
            assumptions: {
              commutingDaysPerMonth: Math.max(1, Math.min(31, Number(commutingDays) || 22)),
              fuelPricePerLitre: Math.max(50, Number(fuelPrice) || 103),
              dailyTolls: Math.max(0, Number(dailyTolls) || 0),
            },
          }),
        });
        const cd = await costRes.json();
        if (cd.breakdown) setCost(cd.breakdown);
      } finally {
        setRecalcLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchorId, mode, commutingDays, fuelPrice, dailyTolls]);

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Listing link copied to clipboard!");
    } catch {
      toast.info("Copy the URL from your address bar to share.");
    }
  }

  async function handleChatWithOwner() {
    if (!user) {
      toast.info("Sign in to message the property owner.");
      router.push("/login");
      return;
    }
    if (user.id === property.ownerId) {
      toast.info("This is your own listing.");
      return;
    }
    // Hard UI check: do NOT open chat before active subscription
    if (!user.hasActiveSubscription && user.role !== "admin") {
      setPaywallOpen(true);
      return;
    }
    setChatStarting(true);
    try {
      const res = await fetch("/api/chat/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: property._id,
          initialMessage: `Hi ${property.ownerName || "Owner"}, I'm interested in "${property.title}" (${formatINR(property.rent)}/mo). Is it available for a visit?`,
        }),
      });
      const data = await res.json();
      if (res.status === 403 && data.code === "SUBSCRIPTION_REQUIRED") {
        setPaywallOpen(true);
        return;
      }
      if (!res.ok) {
        toast.error(data.error || "Could not open chat.");
        return;
      }
      router.push(`/${user.role === "owner" ? "owner" : "renter"}/messages?thread=${data.threadId}`);
    } finally {
      setChatStarting(false);
    }
  }

  async function askAiExplanation() {
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: property._id,
          anchorPlaceId: anchorId,
          mode,
          commutingDaysPerMonth: Number(commutingDays) || 22,
        }),
      });
      const data = await res.json();
      if (data.recommendation) {
        setAiText(data.recommendation);
        if (data.score) setScore(data.score);
      }
    } finally {
      setAiLoading(false);
    }
  }

  const gallery = property.images.length
    ? property.images
    : [{ url: "/images/properties/living-modern-1.jpg", alt: property.title }];

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 pb-10 sm:px-6 sm:pt-10 space-y-6">
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 scroll-mt-24">
        <Link href={`/search?anchor=${anchorId}&mode=${mode}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5c665f] hover:text-[#102c26]">
          <ArrowLeft className="h-4 w-4" />
          Back to search results
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="icon" variant="outline" onClick={handleShare} title="Copy link to share" aria-label="Share property">
            <Share2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant={user?.hasActiveSubscription ? "default" : "outline"}
            onClick={handleChatWithOwner}
            disabled={chatStarting}
          >
            {user?.hasActiveSubscription ? (
              <MessageSquare className="h-3.5 w-3.5" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-[#c88b52]" />
            )}
            {chatStarting ? "Opening..." : user?.hasActiveSubscription ? "Chat with Owner" : "Chat with Owner (Pro)"}
          </Button>
          <Button size="sm" variant={isSaved ? "default" : "outline"} onClick={() => toggleSave(property._id)}>
            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
            {isSaved ? "Saved" : "Save"}
          </Button>
          <Button size="sm" variant={isCompared ? "navy" : "outline"} onClick={() => toggleCompare(property._id)}>
            <GitCompareArrows className="h-3.5 w-3.5" />
            {isCompared ? "In Compare" : "Add to Compare"}
          </Button>
          <Button asChild size="sm" variant="lime">
            <Link href={`/renter/payments?propertyId=${property._id}`}>
              <Wallet className="h-3.5 w-3.5" />
              Pay Rent
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.95fr]">
        {/* Left column: gallery + description + amenities + map */}
        <div className="space-y-5">
          {/* Gallery with smooth crossfade & fullscreen lightbox */}
          <Card className="overflow-hidden">
            <div
              onClick={() => setLightboxOpen(true)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && setLightboxOpen(true)}
              className="group relative h-64 sm:h-96 bg-[#e5dfd0] overflow-hidden cursor-zoom-in"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePhoto}
                  initial={{ opacity: 0.25, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.25, scale: 0.99 }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  className="relative h-full w-full"
                >
                  <Image
                    src={gallery[activePhoto]?.url || gallery[0]!.url}
                    alt={gallery[activePhoto]?.alt || property.title}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </motion.div>
              </AnimatePresence>
              <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                <Badge variant="navy">{property.bhk} BHK</Badge>
                <Badge variant="muted" className="bg-white/95 text-[#102c26] capitalize">
                  {property.furnishing.replace("-", " ")}
                </Badge>
                {property.isDemoData && <Badge variant="amber">Demo Listing</Badge>}
              </div>
              <div className="absolute bottom-3 right-3 flex items-center gap-2">
                <span className="rounded-full bg-[#102c26]/75 backdrop-blur-md px-2.5 py-1 text-[11px] font-semibold text-white">
                  {activePhoto + 1} / {gallery.length}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#102c26]/75 backdrop-blur-md text-[#d8f36a] group-hover:scale-110 transition-transform">
                  <Expand className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
            {gallery.length > 1 && (
              <div className="flex gap-2 p-3 overflow-x-auto bg-[#f5f2e9] border-t border-[#dfd8c7]">
                {gallery.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActivePhoto(i)}
                    className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer ${
                      i === activePhoto ? "border-[#102c26]" : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <Image src={img.url} alt={img.alt} fill sizes="96px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </Card>

          {/* Details */}
          <Card className="p-6 space-y-5">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#102c26]">{property.title}</h1>
              <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[#5c665f]">
                <MapPin className="h-4 w-4 text-[#102c26]" />
                {property.address}
              </p>
              <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#334155]">
                <span className="rounded-md bg-[#ebe6d8] px-2.5 py-1 font-medium">{property.areaSqFt} sq.ft.</span>
                <span className="rounded-md bg-[#ebe6d8] px-2.5 py-1 font-medium">Available: {property.availableFrom || "Immediate"}</span>
                {property.ownerName && (
                  <span className="rounded-md bg-[#ebe6d8] px-2.5 py-1 font-medium">Listed by: {property.ownerName}</span>
                )}
              </div>
            </div>

            <div className="space-y-2 border-t border-[#e7e1d2] pt-4">
              <h2 className="font-display text-base font-bold text-[#102c26]">About this property</h2>
              <p className="text-sm text-[#334155] leading-relaxed">{property.description}</p>
            </div>

            <div className="space-y-2.5 border-t border-[#e7e1d2] pt-4">
              <h2 className="font-display text-base font-bold text-[#102c26]">Amenities</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {property.amenities.map((a) => (
                  <div key={a} className="flex items-center gap-2 text-sm text-[#334155]">
                    <Check className="h-4 w-4 text-[#102c26] shrink-0" />
                    {a}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* Route Map */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#102c26]">Commute Route Overview</h2>
              <Badge variant={commute.source === "google_maps_live" ? "success" : "amber"}>
                {commute.source === "google_maps_live" ? "Live Google Maps" : "Demo Estimate"}
              </Badge>
            </div>
            <InteractiveBengaluruMap
              items={[{ property, commute, cost, score }]}
              anchor={{
                placeId: anchorPreset.placeId,
                label: anchorPreset.label,
                lat: anchorPreset.lat,
                lng: anchorPreset.lng,
              }}
              highlightedId={property._id}
              heightClass="h-80"
              showInspectButton={false}
            />
            <p className="text-xs text-[#5c665f] flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 shrink-0" />
              {commute.routeSummary} • Calculated {formatTimestamp(cost.calculatedAt)}
            </p>
          </Card>
        </div>

        {/* Right column: True Monthly Cost Engine + Scenario Calculator + AI Explanation */}
        <div className="space-y-5">
          <Card className="p-5 border border-[#102c26]/20 glass-surface space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#102c26]">
                  True Monthly Cost {recalcLoading ? "(Updating…)" : ""}
                </div>
                <motion.div
                  key={cost.trueMonthlyCost}
                  initial={{ scale: 0.94, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.25 }}
                  className="font-display text-4xl font-extrabold text-[#102c26] tabular-nums mt-0.5"
                >
                  {formatINR(cost.trueMonthlyCost)}
                  <span className="text-base font-medium text-[#5c665f]">/mo</span>
                </motion.div>
              </div>
              <Badge variant={score.totalScore >= 75 ? "success" : "default"} className="text-sm py-1 px-3">
                {score.totalScore}/100
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg bg-[#f5f2e9] border border-[#dfd8c7] p-2.5">
                <div className="text-[#5c665f]">One-way commute</div>
                <div className="mt-0.5 flex items-center gap-1 text-sm font-bold text-[#c88b52]">
                  <Clock className="h-4 w-4" />
                  {formatMinutes(cost.oneWayDurationMinutes)}
                </div>
                <div className="text-[#5c665f] flex items-center gap-1 mt-0.5">
                  <Navigation className="h-3 w-3" /> {formatKm(cost.oneWayDistanceKm)}
                </div>
              </div>
              <div className="rounded-lg bg-[#f5f2e9] border border-[#dfd8c7] p-2.5">
                <div className="text-[#5c665f]">Monthly travel time</div>
                <div className="mt-0.5 text-sm font-bold text-[#102c26] tabular-nums">
                  {formatHours(cost.monthlyCommuteHours)}
                </div>
                <div className="text-[#5c665f] mt-0.5">{cost.commutingDaysPerMonth} round trips/mo</div>
              </div>
            </div>

            {/* Itemized Monthly Cost Table */}
            <div className="space-y-2 text-sm border-t border-[#e7e1d2] pt-3">
              <div className="flex justify-between">
                <span className="text-[#5c665f]">Base monthly rent</span>
                <span className="font-semibold tabular-nums">{formatINR(cost.rent)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5c665f]">Recurring maintenance</span>
                <span className="font-semibold tabular-nums">{formatINR(cost.maintenance)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5c665f]">Recurring parking</span>
                <span className="font-semibold tabular-nums">{formatINR(cost.recurringParking)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5c665f]">
                  {TRANSPORT_MODE_LABELS[cost.mode]} ({formatINR(cost.oneWayFare)} × 2 × {cost.commutingDaysPerMonth}d)
                </span>
                <span className="font-semibold text-[#102c26] tabular-nums">{formatINR(cost.monthlyTransportCost)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#dfd8c7] font-bold text-[#102c26]">
                <span>Total Monthly Outgo</span>
                <span className="tabular-nums">{formatINR(cost.trueMonthlyCost)}</span>
              </div>
            </div>

            {/* Separate refundable deposit */}
            <div className="rounded-lg bg-[#ebe6d8] px-3 py-2 text-xs flex items-center justify-between">
              <span className="text-[#334155]">Refundable Security Deposit (upfront, excluded above)</span>
              <span className="font-bold text-[#102c26] tabular-nums">{formatINR(cost.deposit)}</span>
            </div>

            <p className="text-[11px] text-[#5c665f] leading-relaxed">
              <strong>Assumptions:</strong> {cost.assumptionsUsed.tariffDescription}.{" "}
              {cost.isFareEstimated ? "Estimated fare — not a live quote." : ""}
            </p>
          </Card>

          {/* Interactive Transport Scenario Calculator */}
          <Card className="p-5 space-y-3.5">
            <h2 className="font-display text-base font-bold text-[#102c26]">Transport Scenario Calculator</h2>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="det-anchor">Daily Anchor</Label>
                <StyledSelect
                  id="det-anchor"
                  value={anchorId}
                  onValueChange={setAnchorId}
                  options={BENGALURU_ANCHORS.map((a) => ({
                    value: a.placeId,
                    label: a.shortName,
                    description: a.label,
                    badge: a.category.replace("-", " "),
                  }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="det-mode">Mode</Label>
                  <StyledSelect
                    id="det-mode"
                    value={mode}
                    onValueChange={(v) => setMode(v as TransportMode)}
                    options={(Object.keys(TRANSPORT_MODE_LABELS) as TransportMode[]).map((m) => ({
                      value: m,
                      label: TRANSPORT_MODE_LABELS[m],
                    }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="det-days">Commuting Days/Mo</Label>
                  <Input
                    id="det-days"
                    type="number"
                    min={1}
                    max={31}
                    value={commutingDays}
                    onChange={(e) => setCommutingDays(e.target.value)}
                    className="h-9"
                  />
                </div>
              </div>
              {(mode === "bike" || mode === "car") && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="det-fuel">Petrol Price (₹/L)</Label>
                    <Input id="det-fuel" type="number" value={fuelPrice} onChange={(e) => setFuelPrice(e.target.value)} className="h-9" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="det-tolls">Daily Tolls (₹)</Label>
                    <Input id="det-tolls" type="number" value={dailyTolls} onChange={(e) => setDailyTolls(e.target.value)} className="h-9" />
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Best Value Score Explanation */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#102c26]">Best Value Score Breakdown</h2>
              <Badge variant="muted">Heuristic</Badge>
            </div>
            <div className="space-y-2.5 text-xs">
              {[
                { label: "True Monthly Cost (40%)", data: score.components.trueCost, color: "#102c26" },
                { label: "Commute Duration (30%)", data: score.components.commute, color: "#c88b52" },
                { label: "Amenities Match (15%)", data: score.components.amenities, color: "#3d6b59" },
                { label: "Preference Match (15%)", data: score.components.preferences, color: "#769888" },
              ].map((c, idx) => (
                <div key={c.label} className="space-y-1">
                  <div className="flex justify-between font-medium text-[#334155]">
                    <span>{c.label}</span>
                    <span className="tabular-nums font-bold">{c.data.score}/100</span>
                  </div>
                  <AnimatedScoreBar percent={c.data.score} color={c.color} delay={idx * 0.08} />
                </div>
              ))}
            </div>
            <p className="text-xs text-[#5c665f]">{score.explanation}</p>
          </Card>

          {/* Grounded AI Explanation */}
          <Card className="p-5 space-y-3 bg-[#f0f4ef] border-[#c5d6c8]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#102c26] flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#102c26]" />
                tru-stay AI Insight
              </h2>
              {aiText && (
                <Badge variant={aiText.usedGrok ? "success" : "muted"}>
                  {aiText.usedGrok ? "Grok Live" : "Deterministic"}
                </Badge>
              )}
            </div>
            {aiText ? (
              <div className="space-y-2 text-xs text-[#1e293b] leading-relaxed">
                <p className="font-semibold text-[#102c26]">{aiText.headline}</p>
                <p>{aiText.explanation}</p>
                {aiText.tradeOffs.length > 0 && (
                  <ul className="list-disc pl-4 space-y-1 text-[#475569]">
                    {aiText.tradeOffs.map((t, i) => <li key={i}>{t}</li>)}
                  </ul>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#5c665f]">
                Generate an explanation grounded strictly in this listing&apos;s verified rent, maintenance, and estimated commute data.
              </p>
            )}
            <Button size="sm" onClick={askAiExplanation} disabled={aiLoading} className="w-full">
              <Sparkles className="h-3.5 w-3.5" />
              {aiLoading ? "Analyzing verified data..." : aiText ? "Refresh AI Explanation" : "Explain value of this home"}
            </Button>
          </Card>
        </div>
      </div>

      {/* Similar Homes with 3D Hover Tilt */}
      {similar.length > 0 && (
        <section className="space-y-4 pt-4">
          <h2 className="font-display text-xl font-bold text-[#102c26]">Similar homes nearby</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((s) => (
              <TiltCard3D key={s.property._id} maxTilt={4.5} className="rounded-2xl">
              <Link
                href={`/properties/${s.property._id}?anchor=${anchorId}&mode=${mode}`}
                className="block group h-full"
              >
                <Card className="p-4 h-full hover:border-[#102c26]/50 transition-colors space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-[#102c26] line-clamp-2 leading-snug">
                        {s.property.title}
                      </h3>
                      <p className="text-xs text-[#5c665f] mt-0.5">{s.property.locality} · {s.property.bhk}BHK</p>
                    </div>
                    <Badge variant="lime">{s.score.totalScore}</Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-[#e7e1d2]">
                    <span className="font-bold text-[#102c26] tabular-nums">{formatINR(s.cost.trueMonthlyCost)}/mo</span>
                    <span className="text-[#c88b52] font-semibold">{formatMinutes(s.commute.durationMinutes)}</span>
                  </div>
                </Card>
              </Link>
              </TiltCard3D>
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen Photo Lightbox */}
      <Dialog.Root open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[100] bg-[#102c26]/90 backdrop-blur-md" />
          <Dialog.Content className="fixed inset-4 z-[101] flex flex-col items-center justify-center gap-4 outline-none">
            <Dialog.Title className="sr-only">{property.title} photo gallery</Dialog.Title>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close fullscreen photo"
              className="absolute top-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-[#d8f36a] hover:text-[#102c26] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="relative h-[70vh] w-full max-w-5xl rounded-2xl overflow-hidden shadow-2xl">
              <Image
                src={gallery[activePhoto]?.url || gallery[0]!.url}
                alt={gallery[activePhoto]?.alt || property.title}
                fill
                sizes="95vw"
                className="object-contain bg-[#102c26]"
              />
            </div>
            {gallery.length > 1 && (
              <div className="flex gap-2 overflow-x-auto max-w-full pb-1">
                {gallery.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActivePhoto(i)}
                    className={`relative h-14 w-20 shrink-0 rounded-lg overflow-hidden border-2 cursor-pointer ${
                      i === activePhoto ? "border-[#d8f36a]" : "border-white/20 opacity-70"
                    }`}
                  >
                    <Image src={img.url} alt={img.alt} fill sizes="80px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {/* Subscription Paywall Modal for Renter <-> Owner Chat */}
      <Dialog.Root open={paywallOpen} onOpenChange={setPaywallOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#102c26]/45 backdrop-blur-[1px]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[#dfd8c7] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#fef3c7] text-[#92400e]">
              <Lock className="h-6 w-6" />
            </div>
            <Dialog.Title className="font-display text-xl font-bold text-[#102c26]">
              Subscription required to chat
            </Dialog.Title>
            <Dialog.Description className="text-sm text-[#5c665f] leading-relaxed">
              Direct messaging with property owners is locked on the Free Explorer plan. Upgrade to{" "}
              <strong>tru-stay Plus (₹299/mo)</strong> or <strong>Pro</strong> to unlock instant owner chat, unlimited
              saved homes, and full comparison tools.
            </Dialog.Description>
            <div className="flex justify-end gap-2 pt-2">
              <Button size="sm" variant="outline" onClick={() => setPaywallOpen(false)}>
                Not now
              </Button>
              <Button asChild size="sm">
                <Link href="/pricing">
                  <Sparkles className="h-3.5 w-3.5" />
                  View Plans & Upgrade
                </Link>
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
