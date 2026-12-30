"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import type { RankedPropertyResult } from "@/lib/types";
import { formatINR } from "@/lib/utils";

export function ComparisonCostChart({ items }: { items: RankedPropertyResult[] }) {
  const data = items.map((item) => ({
    name: item.property.locality.length > 14 ? `${item.property.locality.slice(0, 14)}…` : `${item.property.locality} · ${item.property.bhk}BHK`,
    Rent: item.property.rent,
    Transport: item.cost.monthlyTransportCost,
    Maintenance: item.property.maintenance,
    Parking: item.cost.recurringParking,
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e3dccb" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#202824" }} axisLine={{ stroke: "#d5cdba" }} />
          <YAxis
            tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
            tick={{ fontSize: 12, fill: "#5c665f" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(val) => formatINR(Number(val))}
            contentStyle={{ borderRadius: 12, borderColor: "#dfd8c7", fontSize: 12 }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="Rent" stackId="a" fill="#102c26" />
          <Bar dataKey="Maintenance" stackId="a" fill="#4f7568" />
          <Bar dataKey="Parking" stackId="a" fill="#9bb3a7" />
          <Bar dataKey="Transport" stackId="a" fill="#c88b52" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AreaValueBarChart({
  areas,
}: {
  areas: Array<{
    locality: string;
    avgRent: number;
    avgTransportCost: number;
    avgTrueMonthlyCost: number;
    avgCommuteMinutes: number;
  }>;
}) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={areas} margin={{ top: 10, right: 16, left: 4, bottom: 28 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e3dccb" vertical={false} />
          <XAxis
            dataKey="locality"
            interval={0}
            tick={{ fontSize: 10.5, fill: "#202824" }}
            angle={-24}
            textAnchor="end"
            height={62}
          />
          <YAxis
            tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
            tick={{ fontSize: 12, fill: "#5c665f" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(val) => formatINR(Number(val))}
            contentStyle={{ borderRadius: 12, borderColor: "#dfd8c7", fontSize: 12 }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="avgRent" name="Avg Rent" stackId="a" fill="#102c26" />
          <Bar dataKey="avgTransportCost" name="Avg Transport" stackId="a" fill="#c88b52" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RentVsCommuteScatterChart({
  points,
}: {
  points: Array<{
    id: string;
    title: string;
    locality: string;
    rent: number;
    trueMonthlyCost: number;
    transportCost: number;
    commuteMinutes: number;
  }>;
}) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 14, right: 20, left: 10, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e3dccb" />
          <XAxis
            type="number"
            dataKey="commuteMinutes"
            name="Commute"
            unit="m"
            tickMargin={8}
            domain={[0, "dataMax + 5"]}
            tick={{ fontSize: 11, fill: "#5c665f" }}
          />
          <YAxis
            type="number"
            dataKey="trueMonthlyCost"
            name="True Monthly Cost"
            tickMargin={8}
            tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
            tick={{ fontSize: 11, fill: "#5c665f" }}
          />
          <ZAxis type="number" dataKey="transportCost" range={[55, 280]} name="Transport Cost" />
          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0]?.payload as {
                title: string;
                locality: string;
                rent: number;
                transportCost: number;
                trueMonthlyCost: number;
                commuteMinutes: number;
              };
              return (
                <div className="rounded-xl border border-[#dfd8c7] bg-white p-3 shadow-xl text-xs space-y-1">
                  <div className="font-display font-bold text-[#102c26]">{p.title}</div>
                  <div className="text-[#5c665f]">{p.locality}</div>
                  <div className="tabular-nums">Rent: <strong>{formatINR(p.rent)}</strong></div>
                  <div className="tabular-nums">Transport: <strong>{formatINR(p.transportCost)}</strong></div>
                  <div className="tabular-nums text-[#102c26]">True Cost: <strong>{formatINR(p.trueMonthlyCost)}/mo</strong></div>
                  <div className="text-[#8c5420]">One-way: <strong>{p.commuteMinutes} min</strong></div>
                </div>
              );
            }}
          />
          <Scatter name="Properties" data={points} fill="#102c26" fillOpacity={0.82} />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
