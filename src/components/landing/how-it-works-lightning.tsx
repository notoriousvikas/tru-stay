"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Calculator, GitCompareArrows, MapPin, Search, Zap } from "lucide-react";

const STEPS = [
  {
    step: "01",
    icon: MapPin,
    title: "Enter your destination",
    desc: "Pin your office, tech park, or college campus as your daily anchor.",
  },
  {
    step: "02",
    icon: Search,
    title: "Discover suitable homes",
    desc: "Filter admin-approved Bengaluru listings by BHK, furnishing, and travel time.",
  },
  {
    step: "03",
    icon: Calculator,
    title: "Calculate true cost",
    desc: "Sum rent, maintenance, parking, and round-trip transport deterministically.",
  },
  {
    step: "04",
    icon: GitCompareArrows,
    title: "Compare & pick with AI",
    desc: "Rank up to 4 homes side by side and ask TrueStay AI about trade-offs.",
  },
] as const;

export function HowItWorksLightning() {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  return (
    <div className="grid gap-6 md:grid-cols-4 relative">
      {/* Base dashed connecting line on desktop */}
      <div className="hidden md:block absolute top-11 left-[12.5%] right-[12.5%] h-[2px] border-t-2 border-dashed border-[#cfc7b4]" />

      {/* Electrified glowing beam charging up to the hovered step */}
      {hoveredIdx !== null && hoveredIdx > 0 && (
        <motion.div
          initial={{ scaleX: 0, opacity: 0.4 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
          style={{
            left: "12.5%",
            width: `${(hoveredIdx / 3) * 75}%`,
            transformOrigin: "left center",
          }}
          className="hidden md:block absolute top-[43px] h-[4px] rounded-full animate-spark-beam shadow-[0_0_16px_rgba(216,243,106,0.9)] z-[1]"
        />
      )}

      {STEPS.map((item, i) => {
        const Icon = item.icon;
        const isActive = hoveredIdx === i;
        const isLit = hoveredIdx !== null && i <= hoveredIdx;

        return (
          <motion.div
            key={item.step}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.36, delay: i * 0.06 }}
            onMouseEnter={() => setHoveredIdx(i)}
            onMouseLeave={() => setHoveredIdx(null)}
            onFocus={() => setHoveredIdx(i)}
            onBlur={() => setHoveredIdx(null)}
            tabIndex={0}
            className="group relative z-10 text-center space-y-4 rounded-3xl px-3 py-4 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d8f36a]"
          >
            {/* Electric radial halo behind icon box */}
            <div
              className={`pointer-events-none mx-auto absolute left-1/2 top-4 -translate-x-1/2 h-24 w-24 rounded-full blur-2xl transition-opacity duration-300 ${
                isActive ? "opacity-100 bg-[#d8f36a]/75 animate-electric-flicker" : "opacity-0"
              }`}
            />

            {/* Main Step Icon Tile */}
            <motion.div
              animate={{
                y: isActive ? -6 : 0,
                scale: isActive ? 1.07 : 1,
              }}
              transition={{ type: "spring", stiffness: 420, damping: 22 }}
              className={`relative mx-auto flex h-22 w-22 items-center justify-center rounded-3xl border-2 overflow-hidden transition-all duration-200 ${
                isActive
                  ? "border-[#d8f36a] bg-[#102c26] shadow-[0_0_28px_rgba(216,243,106,0.65),0_14px_30px_rgba(16,44,38,0.28)]"
                  : isLit
                    ? "border-[#102c26]/40 bg-white shadow-[0_0_16px_rgba(216,243,106,0.3)]"
                    : "border-[#dfd8c7] bg-white shadow-sm"
              }`}
            >
              {/* Diagonal lightning sheen sweep on hover */}
              {isActive && (
                <span className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#d8f36a]/60 to-transparent animate-lightning-sheen" />
              )}

              {/* Subtle crackling SVG bolt flash overlay */}
              {isActive && (
                <svg
                  viewBox="0 0 88 88"
                  fill="none"
                  className="pointer-events-none absolute inset-0 h-full w-full animate-electric-flicker"
                  aria-hidden="true"
                >
                  <path
                    d="M14 22 L28 14 L22 30 L38 20"
                    stroke="#d8f36a"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.7"
                  />
                  <path
                    d="M72 64 L58 72 L64 56 L50 66"
                    stroke="#d8f36a"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.7"
                  />
                </svg>
              )}

              <Icon
                className={`relative z-10 h-8 w-8 transition-colors duration-200 ${
                  isActive ? "text-[#d8f36a] drop-shadow-[0_0_10px_rgba(216,243,106,0.85)]" : "text-[#102c26]"
                }`}
                strokeWidth={isActive ? 2.1 : 1.8}
              />
            </motion.div>

            {/* Step number badge with tiny lightning spark on hover */}
            <div className="pointer-events-none absolute left-1/2 top-2 translate-x-6 z-20">
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold transition-all duration-200 ${
                  isActive
                    ? "bg-[#d8f36a] text-[#102c26] shadow-[0_0_14px_rgba(216,243,106,0.95)] scale-110"
                    : isLit
                      ? "bg-[#102c26] text-[#d8f36a]"
                      : "bg-[#d8f36a] text-[#102c26]"
                }`}
              >
                {isActive && <Zap className="h-2.5 w-2.5 fill-current" />}
                {item.step}
              </span>
            </div>

            {/* Step Copy */}
            <div className="space-y-1.5 px-2">
              <h3
                className={`font-display text-base font-bold transition-colors duration-200 ${
                  isActive ? "text-[#0d241f]" : "text-[#102c26]"
                }`}
              >
                {item.title}
              </h3>
              <p className="text-xs text-[#5c665f] leading-relaxed">{item.desc}</p>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
