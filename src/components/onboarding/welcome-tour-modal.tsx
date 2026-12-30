"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  GitCompareArrows,
  Headphones,
  MapPin,
  Megaphone,
  MessageSquare,
  Play,
  Receipt,
  Sparkles,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/navbar";
import { useAppContext } from "@/components/providers/auth-context";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "truestay_welcome_tour_seen_v1";
const SLIDE_DURATION_MS = 5200;

interface SlideDef {
  id: string;
  eyebrow: string;
  title: string;
  accent: string;
  subtitle: string;
}

const SLIDES: SlideDef[] = [
  {
    id: "why",
    eyebrow: "Why tru-stay.",
    title: "Rent is only ",
    accent: "half the story.",
    subtitle:
      "A cheaper flat far from work can cost the same every month — plus 25+ extra hours stuck in Bengaluru traffic.",
  },
  {
    id: "map",
    eyebrow: "Smart Commute Search",
    title: "Start from where you ",
    accent: "go daily.",
    subtitle:
      "Pin ITPL, RMZ Ecospace, Manyata, or your college campus. Every home is scored by True Monthly Cost and commute time.",
  },
  {
    id: "ai",
    eyebrow: "tru-stay AI Agent",
    title: "Ask in plain ",
    accent: "English.",
    subtitle:
      "Our multi-agent assistant searches verified listings, calculates commutes, compares transport modes, and never invents homes.",
  },
  {
    id: "features",
    eyebrow: "All-in-One Renting",
    title: "From search to ",
    accent: "rent receipt.",
    subtitle:
      "Compare up to 4 homes side by side, chat with verified owners, pay rent in demo mode with HRA receipts, and get Help Desk support.",
  },
  {
    id: "owners",
    eyebrow: "For Owners Too",
    title: "Wallet & ",
    accent: "Sponsored Ads.",
    subtitle:
      "Property owners receive rent credits in their Owner Wallet, pause/resume Sponsored Ads pinned on top, and manage approved listings.",
  },
];

function SlideVisual({ id }: { id: string }) {
  if (id === "why") {
    return (
      <div className="space-y-3 rounded-2xl bg-[#0d241f] p-4 sm:p-5 border border-white/10">
        {[
          {
            label: "Home A · Farther",
            rentPct: 56,
            travelPct: 24,
            rent: "₹12,000",
            travel: "₹5,000",
            total: "₹17,000/mo",
            time: "60 min/way",
            badge: "44 hrs/mo",
            win: false,
          },
          {
            label: "Home B · Closer",
            rentPct: 70,
            travelPct: 10,
            rent: "₹15,000",
            travel: "₹2,000",
            total: "₹17,000/mo",
            time: "25 min/way",
            badge: "Saves 25.7 hrs",
            win: true,
          },
        ].map((row, idx) => (
          <div key={row.label} className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-white">{row.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  row.win ? "bg-[#d8f36a] text-[#102c26]" : "bg-white/10 text-[#c7d3cc]"
                }`}
              >
                {row.time} · {row.badge}
              </span>
            </div>
            <div className="h-7 w-full rounded-full bg-white/10 overflow-hidden flex">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${row.rentPct}%` }}
                transition={{ duration: 0.75, delay: idx * 0.15, ease: "easeOut" }}
                className="h-full bg-[#e6eee9] flex items-center justify-center text-[10px] font-extrabold text-[#102c26] whitespace-nowrap px-2"
              >
                Rent {row.rent}
              </motion.div>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${row.travelPct}%` }}
                transition={{ duration: 0.65, delay: 0.35 + idx * 0.15, ease: "easeOut" }}
                className={`h-full flex items-center justify-center text-[10px] font-extrabold whitespace-nowrap px-1.5 ${
                  row.win ? "bg-[#d8f36a] text-[#102c26]" : "bg-[#c88b52] text-white"
                }`}
              >
                {row.travel}
              </motion.div>
            </div>
          </div>
        ))}
        <div className="pt-1 text-center text-[11px] font-semibold text-[#d8f36a]">
          Same ₹17,000/mo outgo — Home B gives you a full extra day back every month.
        </div>
      </div>
    );
  }

  if (id === "map") {
    return (
      <div className="relative h-44 sm:h-48 rounded-2xl bg-[#0d241f] border border-white/10 overflow-hidden p-4">
        {/* Subtle grid */}
        <div
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              "linear-gradient(to right, #d8f36a 1px, transparent 1px), linear-gradient(to bottom, #d8f36a 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
        {/* Animated route line */}
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 180" fill="none">
          <motion.path
            d="M 85 110 Q 170 40 215 92 T 320 75"
            stroke="#d8f36a"
            strokeWidth="3"
            strokeDasharray="6 5"
            initial={{ pathLength: 0, opacity: 0.3 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
          />
        </svg>
        {/* Workplace Anchor */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 20, delay: 0.1 }}
          className="absolute left-[14%] top-[52%] flex items-center gap-1.5 rounded-full bg-[#c88b52] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-lg"
        >
          <MapPin className="h-3.5 w-3.5" />
          ITPL Anchor
        </motion.div>
        {/* Price Pins */}
        {[
          { left: "46%", top: "30%", price: "₹17.1k · 9m", best: true, delay: 0.4 },
          { left: "66%", top: "54%", price: "₹16.2k · 10m", best: false, delay: 0.6 },
          { left: "24%", top: "20%", price: "₹24.6k · 22m", best: false, delay: 0.75 },
        ].map((pin) => (
          <motion.div
            key={pin.price}
            initial={{ y: -12, scale: 0.6, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 340, damping: 20, delay: pin.delay }}
            style={{ left: pin.left, top: pin.top }}
            className={`absolute rounded-full px-3 py-1 text-[11px] font-extrabold shadow-xl ${
              pin.best
                ? "bg-[#d8f36a] text-[#102c26] ring-4 ring-[#d8f36a]/25"
                : "bg-white text-[#102c26]"
            }`}
          >
            {pin.price}
          </motion.div>
        ))}
        <div className="absolute bottom-3 right-3 rounded-full bg-white/10 backdrop-blur-xs px-3 py-1 text-[10px] font-semibold text-[#e6eee9] inline-flex items-center gap-1">
          <Clock className="h-3 w-3 text-[#d8f36a]" />
          Ranked by Best Value (0–100)
        </div>
      </div>
    );
  }

  if (id === "ai") {
    const steps = [
      "Understanding requirements",
      "Searching approved homes",
      "Calculating commute matrix",
      "Comparing monthly costs",
      "Grounded recommendation",
    ];
    return (
      <div className="rounded-2xl bg-[#0d241f] border border-white/10 p-4 space-y-3">
        <div className="rounded-xl bg-white/10 px-3.5 py-2 text-xs text-white font-medium">
          “Find a 1BHK near Whitefield under ₹20,000 including metro travel.”
        </div>
        <div className="grid gap-1.5">
          {steps.map((label, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.14, duration: 0.35 }}
              className="flex items-center justify-between rounded-xl bg-white/[0.06] px-3 py-1.5 text-xs text-[#e6eee9]"
            >
              <span className="flex items-center gap-2">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#d8f36a] text-[#102c26] text-[9px] font-extrabold">
                  {i + 1}
                </span>
                {label}
              </span>
              <Sparkles className="h-3.5 w-3.5 text-[#d8f36a]" />
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  if (id === "features") {
    const feats = [
      { icon: GitCompareArrows, title: "4-Home Compare", sub: "Side-by-side stacked chart" },
      { icon: Receipt, title: "Rent Payments", sub: "Demo UPI/Card + HRA receipt" },
      { icon: MessageSquare, title: "Owner Chat", sub: "Direct verified messaging" },
      { icon: Headphones, title: "Help Desk", sub: "Tracked tickets & FAQs" },
    ];
    return (
      <div className="grid grid-cols-2 gap-2.5">
        {feats.map((f, i) => {
          const Icon = f.icon;
          return (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, scale: 0.9, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: i * 0.1, type: "spring", stiffness: 320, damping: 24 }}
              className="rounded-2xl bg-[#0d241f] border border-white/10 p-3.5 space-y-1.5"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#d8f36a] text-[#102c26]">
                <Icon className="h-4 w-4" />
              </div>
              <div className="font-display text-sm font-bold text-white">{f.title}</div>
              <div className="text-[11px] text-[#9cb0a5]">{f.sub}</div>
            </motion.div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-[#0d241f] border border-white/10 p-4 space-y-3">
      <div className="flex items-center justify-between rounded-xl bg-white/[0.06] p-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d8f36a] text-[#102c26]">
            <Wallet className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#9cb0a5]">Owner Wallet</div>
            <div className="font-display text-lg font-extrabold text-white tabular-nums">₹12,001</div>
          </div>
        </div>
        <span className="rounded-full bg-[#ecfdf3] px-2.5 py-0.5 text-[10px] font-bold text-[#166534]">
          Auto Rent Credits
        </span>
      </div>

      <motion.div
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.25, duration: 0.45 }}
        className="rounded-xl border border-[#c88b52]/70 bg-[#fffdf8] p-3 flex items-center justify-between gap-2 text-[#102c26]"
      >
        <div className="space-y-0.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#c88b52] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
            <Megaphone className="h-2.5 w-2.5" />
            Sponsored · Top Spot
          </span>
          <div className="text-xs font-bold">Sunlit 2BHK Near Nallurhalli Metro</div>
        </div>
        <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-[#166534] shrink-0">
          <Zap className="h-3 w-3" /> Live
        </span>
      </motion.div>
    </div>
  );
}

export function WelcomeTourModal() {
  const pathname = usePathname();
  const { user, loadingUser } = useAppContext();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // Listen for manual replay event from anywhere (e.g., Footer "Watch Tour")
  useEffect(() => {
    const onOpen = () => {
      setIndex(0);
      setPaused(false);
      setOpen(true);
    };
    window.addEventListener("truestay:open-tour", onOpen);
    return () => window.removeEventListener("truestay:open-tour", onOpen);
  }, []);

  // Auto-open once for brand-new signed-out visitors on the landing page
  useEffect(() => {
    if (loadingUser || user || pathname !== "/") return;
    try {
      if (window.localStorage.getItem(STORAGE_KEY)) return;
    } catch {
      return;
    }
    const timer = window.setTimeout(() => {
      setIndex(0);
      setOpen(true);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [loadingUser, user, pathname]);

  // Auto-advance slides when open and not paused
  useEffect(() => {
    if (!open || paused || index >= SLIDES.length - 1) return;
    const t = window.setTimeout(() => setIndex((i) => Math.min(SLIDES.length - 1, i + 1)), SLIDE_DURATION_MS);
    return () => window.clearTimeout(t);
  }, [open, paused, index]);

  // Escape key closes cleanly
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeTour();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(SLIDES.length - 1, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function closeTour() {
    setOpen(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // ignore storage errors
    }
  }

  const slide = SLIDES[index]!;
  const isLast = index === SLIDES.length - 1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#091b17]/70 backdrop-blur-md p-3 sm:p-6"
          onClick={closeTour}
          role="dialog"
          aria-modal="true"
          aria-label="Welcome to tru-stay feature tour"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="relative w-full max-w-xl rounded-[32px] border border-white/15 bg-gradient-to-b from-[#102c26] to-[#0a1d19] text-white shadow-[0_30px_90px_rgba(0,0,0,0.45)] overflow-hidden"
          >
            {/* Story Progress Bars */}
            <div className="flex gap-1.5 px-5 pt-4">
              {SLIDES.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Go to slide ${i + 1}: ${s.eyebrow}`}
                  className="h-1.5 flex-1 rounded-full bg-white/15 overflow-hidden cursor-pointer"
                >
                  {i < index ? (
                    <div className="h-full w-full bg-[#d8f36a]" />
                  ) : i === index ? (
                    <motion.div
                      key={`bar-${index}-${paused}`}
                      initial={{ width: paused ? "55%" : "0%" }}
                      animate={{ width: paused ? "55%" : "100%" }}
                      transition={{ duration: paused || isLast ? 0.2 : SLIDE_DURATION_MS / 1000, ease: "linear" }}
                      className="h-full bg-[#d8f36a]"
                    />
                  ) : null}
                </button>
              ))}
            </div>

            {/* Top Bar */}
            <div className="flex items-center justify-between px-5 pt-3.5 pb-2">
              <div className="flex items-center gap-2.5">
                <BrandLogo inverted className="text-[1.15rem]" />
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#d8f36a]">
                  {slide.eyebrow}
                </span>
              </div>
              <button
                type="button"
                onClick={closeTour}
                aria-label="Skip welcome tour"
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#d4ded8] hover:bg-white/20 hover:text-white cursor-pointer"
              >
                Skip
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Animated Slide Content */}
            <div className="px-5 sm:px-6 py-4 min-h-[340px] flex flex-col justify-between gap-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={slide.id}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.28, ease: "easeOut" }}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                      {slide.title}
                      <span className="text-[#d8f36a]">{slide.accent}</span>
                    </h2>
                    <p className="text-xs sm:text-sm text-[#cdd9d2] leading-relaxed">{slide.subtitle}</p>
                  </div>
                  <SlideVisual id={slide.id} />
                </motion.div>
              </AnimatePresence>

              {/* Footer Controls */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => setIndex((i) => Math.max(0, i - 1))}
                    aria-label="Previous slide"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white hover:bg-white/15 disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="text-[11px] font-semibold text-[#9cb0a5] tabular-nums px-1">
                    {index + 1} / {SLIDES.length}
                  </span>
                </div>

                {isLast ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild size="sm" variant="glass" className="rounded-full" onClick={closeTour}>
                      <Link href="/login">Quick Demo Login</Link>
                    </Button>
                    <Button asChild size="sm" variant="lime" className="rounded-full" onClick={closeTour}>
                      <Link href="/search">
                        Explore Homes
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    variant="lime"
                    className="rounded-full"
                    onClick={() => setIndex((i) => Math.min(SLIDES.length - 1, i + 1))}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ReplayTourButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("truestay:open-tour"))}
      className={
        className ||
        "inline-flex items-center gap-1.5 text-xs font-semibold text-[#d8f36a] hover:underline cursor-pointer"
      }
    >
      <Play className="h-3 w-3 fill-current" />
      Watch Feature Tour
    </button>
  );
}
