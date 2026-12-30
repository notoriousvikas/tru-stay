"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatINR } from "@/lib/utils";
import { Label } from "@/components/ui/input";
import { Calculator } from "lucide-react";

export function InteractiveCostCalculator() {
  const [rent, setRent] = useState(16000);
  const [dailyTravel, setDailyTravel] = useState(140);
  const [days, setDays] = useState(22);
  const [maintenance, setMaintenance] = useState(1800);

  const monthlyTransport = dailyTravel * days;
  const total = rent + monthlyTransport + maintenance;

  const chartData = [
    { name: "Rent", value: rent, color: "#102c26" },
    { name: "Commute Transport", value: monthlyTransport, color: "#c88b52" },
    { name: "Maintenance", value: maintenance, color: "#80a392" },
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] items-center rounded-[32px] border border-[#dfd8c7] bg-white p-6 sm:p-10 shadow-sm">
      <div className="space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#e6eee9] px-3 py-1 text-xs font-bold text-[#102c26]">
          <Calculator className="h-3.5 w-3.5" />
          Live True Cost Simulator
        </div>
        <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#102c26] leading-tight">
          Test your real monthly outgo before you tour a flat.
        </h3>

        <div className="space-y-5">
          {[
            { label: "Monthly Rent", value: rent, set: setRent, min: 6000, max: 60000, step: 500, fmt: formatINR(rent) },
            { label: "Daily Round-Trip Travel", value: dailyTravel, set: setDailyTravel, min: 0, max: 600, step: 10, fmt: `${formatINR(dailyTravel)}/day` },
            { label: "Commuting Days / Month", value: days, set: setDays, min: 1, max: 30, step: 1, fmt: `${days} days` },
            { label: "Recurring Maintenance", value: maintenance, set: setMaintenance, min: 0, max: 8000, step: 200, fmt: formatINR(maintenance) },
          ].map((s) => (
            <div key={s.label} className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>{s.label}</Label>
                <span className="font-display text-sm font-extrabold text-[#102c26] tabular-nums">{s.fmt}</span>
              </div>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={s.value}
                onChange={(e) => s.set(Number(e.target.value))}
                className="w-full h-2 rounded-full bg-[#ebe6d8] appearance-none cursor-pointer accent-[#102c26]"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Live Breakdown Chart */}
      <div className="rounded-3xl bg-[#f5f2e9] p-6 sm:p-7 space-y-5 border border-[#e3dccb]">
        <div className="text-center">
          <div className="text-xs font-bold uppercase tracking-widest text-[#5c665f]">
            Estimated True Monthly Cost
          </div>
          <motion.div
            key={total}
            initial={{ scale: 0.96, opacity: 0.7 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="font-display text-4xl sm:text-5xl font-extrabold text-[#102c26] tabular-nums mt-1"
          >
            {formatINR(total)}
          </motion.div>
          <div className="text-xs text-[#5c665f] mt-1">
            {total > rent ? `${Math.round(((total - rent) / total) * 100)}% goes beyond headline rent` : "Zero extra cost beyond rent"}
          </div>
        </div>

        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={84}
                paddingAngle={3}
                strokeWidth={0}
              >
                {chartData.map((d) => (
                  <Cell key={d.name} fill={d.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(val) => formatINR(Number(val))}
                contentStyle={{ borderRadius: 12, borderColor: "#dfd8c7", fontSize: 12 }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#dfd8c7] text-center">
          {chartData.map((d) => (
            <div key={d.name}>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5c665f]">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                {d.name.split(" ")[0]}
              </div>
              <div className="font-display text-sm font-bold text-[#102c26] tabular-nums mt-0.5">
                {formatINR(d.value)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
