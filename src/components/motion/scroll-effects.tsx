"use client";

import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";
import { MapPin } from "lucide-react";

/**
 * Silky Electric Lime scroll-progress indicator pinned along the viewport top.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 z-50 h-[3px] origin-left bg-[#d8f36a] shadow-[0_0_10px_rgba(216,243,106,0.75)] pointer-events-none"
    />
  );
}

/**
 * Subtle GPU-accelerated parallax wrapper for hero photography.
 */
export function HeroParallaxImage({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.02, 1.1]);

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      <motion.div style={{ y, scale }} className="relative h-full w-full will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Smooth staggered entrance container for card grids & sections.
 */
export function StaggerGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: 0.065, delayChildren: 0.04 },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Animated horizontal progress bar that sweeps smoothly into view.
 */
export function AnimatedScoreBar({
  percent,
  color = "#102c26",
  delay = 0,
}: {
  percent: number;
  color?: string;
  delay?: number;
}) {
  const safe = Math.max(0, Math.min(100, percent));
  return (
    <div className="h-2 w-full rounded-full bg-[#e7e1d2] overflow-hidden">
      <motion.div
        initial={{ width: 0 }}
        whileInView={{ width: `${safe}%` }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}

/**
 * Seamless infinite ticker showcasing Bengaluru tech parks, colleges & localities.
 * Pauses gracefully on hover.
 */
const TICKER_ITEMS = [
  "ITPL Whitefield",
  "HSR Layout",
  "RMZ Ecospace Bellandur",
  "Indiranagar Metro",
  "Christ University",
  "Manyata Tech Park",
  "Electronic City Phase 1",
  "Koramangala 4th Block",
  "Bagmane Constellation",
  "BTM Layout",
  "Marathahalli ORR",
  "EGL Domlur",
];

export function BengaluruTickerStrip() {
  const row = [...TICKER_ITEMS, ...TICKER_ITEMS];
  return (
    <div className="relative w-full overflow-hidden border-y border-[#dfd8c7] bg-[#102c26] py-3.5 group">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#102c26] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#102c26] to-transparent" />
      <div className="flex w-max items-center gap-8 animate-[tsMarquee_32s_linear_infinite] group-hover:[animation-play-state:paused]">
        {row.map((label, idx) => (
          <span
            key={`${label}-${idx}`}
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#f5f2e9]/90 whitespace-nowrap"
          >
            <MapPin className="h-3.5 w-3.5 text-[#d8f36a]" />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
