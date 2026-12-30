"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Clock, TrendingDown } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/card";
import { TiltCard3D } from "@/components/motion/tilt-3d";

export function WhyTrueStayComparison() {
  const [days, setDays] = useState(22);

  // Proportional illustrative comparison
  const propA = {
    label: "Property A",
    tag: "Cheaper Rent · Farther",
    rent: 12000,
    transportPerDay: Math.round(5000 / 22),
    oneWayMin: 60,
  };
  const propB = {
    label: "Property B",
    tag: "Closer to Work",
    rent: 15000,
    transportPerDay: Math.round(2000 / 22),
    oneWayMin: 25,
  };

  const aTransport = days === 22 ? 5000 : propA.transportPerDay * days;
  const bTransport = days === 22 ? 2000 : propB.transportPerDay * days;
  const aTotal = propA.rent + aTransport;
  const bTotal = propB.rent + bTransport;
  const aHours = Number(((propA.oneWayMin * 2 * days) / 60).toFixed(1));
  const bHours = Number(((propB.oneWayMin * 2 * days) / 60).toFixed(1));
  const savedHours = Number((aHours - bHours).toFixed(1));
  const maxVal = Math.max(aTotal, bTotal, 18000);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs font-medium text-[#5c665f]">
          Illustrative example for Bengaluru commutes ({days} office days/month)
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd8c7] bg-white p-1">
          {[12, 18, 22, 26].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                days === d ? "bg-[#102c26] text-[#d8f36a]" : "text-[#5c665f] hover:text-[#102c26]"
              }`}
            >
              {d} days
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Property A */}
        <TiltCard3D maxTilt={4} className="rounded-3xl">
        <div className="h-full rounded-3xl border border-[#dfd8c7] bg-white p-6 sm:p-7 space-y-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[#8c5420]">{propA.tag}</div>
              <h3 className="font-display text-xl font-bold text-[#102c26] mt-0.5">{propA.label}</h3>
            </div>
            <Badge variant="amber">Low Rent Trap</Badge>
          </div>

          <div>
            <div className="text-xs text-[#5c665f]">True Monthly Cost</div>
            <div className="font-display text-4xl font-extrabold text-[#202824] tabular-nums mt-0.5">
              {formatINR(aTotal)}
              <span className="text-base font-medium text-[#5c665f]">/mo</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="h-5 w-full rounded-full bg-[#ebe6d8] overflow-hidden flex">
              <motion.div
                className="h-full bg-[#102c26]"
                initial={false}
                animate={{ width: `${(propA.rent / maxVal) * 100}%` }}
                transition={{ duration: 0.45, ease: "easeOut" }}
              />
              <motion.div
                className="h-full bg-[#c88b52]"
                initial={false}
                animate={{ width: `${(aTransport / maxVal) * 100}%` }}
                transition={{ duration: 0.45, ease: "easeOut" }}
              />
            </div>
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-[#102c26] tabular-nums">Rent {formatINR(propA.rent)}</span>
              <span className="text-[#8c5420] tabular-nums">Transport {formatINR(aTransport)}</span>
            </div>
          </div>

          <div className="pt-4 border-t border-[#ebe6d8] flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#8c5420]">
              <Clock className="h-4 w-4" />
              {propA.oneWayMin} min one-way
            </span>
            <span className="font-bold text-[#202824] tabular-nums">{aHours} hrs/mo commuting</span>
          </div>
        </div>
        </TiltCard3D>

        {/* Property B */}
        <TiltCard3D maxTilt={4} className="rounded-3xl">
        <div className="h-full rounded-3xl border-2 border-[#102c26] bg-[#102c26] text-white p-6 sm:p-7 space-y-5 shadow-xl relative overflow-hidden">
          <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[#d8f36a]/10 blur-2xl pointer-events-none" />
          <div className="flex items-start justify-between gap-3 relative">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[#d8f36a]">{propB.tag}</div>
              <h3 className="font-display text-xl font-bold text-white mt-0.5">{propB.label}</h3>
            </div>
            <Badge variant="lime">TrueStay Pick</Badge>
          </div>

          <div className="relative">
            <div className="text-xs text-[#c7d3cc]">True Monthly Cost</div>
            <div className="font-display text-4xl font-extrabold text-white tabular-nums mt-0.5">
              {formatINR(bTotal)}
              <span className="text-base font-medium text-[#b5c4bc]">/mo</span>
            </div>
          </div>

          <div className="space-y-2.5 relative">
            <div className="h-5 w-full rounded-full bg-white/10 overflow-hidden flex">
              <motion.div
                className="h-full bg-[#f5f2e9]"
                initial={false}
                animate={{ width: `${(propB.rent / maxVal) * 100}%` }}
                transition={{ duration: 0.45, ease: "easeOut" }}
              />
              <motion.div
                className="h-full bg-[#d8f36a]"
                initial={false}
                animate={{ width: `${(bTransport / maxVal) * 100}%` }}
                transition={{ duration: 0.45, ease: "easeOut" }}
              />
            </div>
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-[#f5f2e9] tabular-nums">Rent {formatINR(propB.rent)}</span>
              <span className="text-[#d8f36a] tabular-nums">Transport {formatINR(bTransport)}</span>
            </div>
          </div>

          <div className="pt-4 border-t border-white/15 flex items-center justify-between text-xs relative">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#d8f36a]">
              <TrendingDown className="h-4 w-4" />
              {propB.oneWayMin} min one-way
            </span>
            <span className="font-bold text-white tabular-nums">Saves {savedHours} hrs/mo!</span>
          </div>
        </div>
        </TiltCard3D>
      </div>
    </div>
  );
}
