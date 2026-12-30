import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Clock, Sparkles } from "lucide-react";
import type { RankedPropertyResult } from "@/lib/types";
import { formatINR, formatMinutes } from "@/lib/utils";
import { Badge } from "@/components/ui/card";

export function AIDiscoveryShowcase({ recommendations }: { recommendations: RankedPropertyResult[] }) {
  const picks = recommendations.slice(0, 2);

  return (
    <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] items-center">
      <div className="space-y-5">
        <Badge variant="lime" className="px-3 py-1">
          <Sparkles className="h-3.5 w-3.5" />
          Multi-Agent Intelligence
        </Badge>
        <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white leading-[1.12]">
          Your personal home discovery agent.
        </h2>
        <p className="text-sm sm:text-base text-[#c7d3cc] leading-relaxed max-w-lg">
          TrueStay AI doesn&apos;t guess prices or hallucinate listings. It parses your constraints,
          queries approved MongoDB homes, computes your commute matrix, ranks by real monthly cost,
          and explains every trade-off transparently.
        </p>
        <ul className="space-y-2.5 text-sm text-[#e6eee9]">
          {[
            "Search Agent extracts BHK, anchor, mode & budget caps",
            "Commute & Cost Agents run deterministic calculations",
            "Ranking Agent enforces hard constraints before scoring",
          ].map((line) => (
            <li key={line} className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#d8f36a] shrink-0" />
              {line}
            </li>
          ))}
        </ul>
        <div className="pt-2">
          <Link
            href="/renter/ai"
            className="inline-flex items-center gap-2 rounded-full bg-[#d8f36a] px-6 py-3 text-sm font-bold text-[#102c26] hover:bg-[#cbe952] transition-colors"
          >
            Try TrueStay AI
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#102c26] text-[#d8f36a]">
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      </div>

      {/* Interactive Conversation Preview Card */}
      <div className="rounded-[28px] border border-white/15 bg-white/8 backdrop-blur-md p-5 sm:p-6 space-y-4 shadow-2xl">
        {/* User message */}
        <div className="flex justify-end">
          <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#d8f36a] px-4 py-3 text-xs sm:text-sm font-semibold text-[#102c26]">
            Find homes under ₹25,000 total monthly cost near my office in Whitefield.
          </div>
        </div>

        {/* Agent Activity Strip */}
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {["Requirements parsed", "DB filtered", "Commute computed", "Costs ranked"].map((step) => (
            <span
              key={step}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-[#d8f36a]"
            >
              <CheckCircle2 className="h-3 w-3" />
              {step}
            </span>
          ))}
        </div>

        {/* Assistant response */}
        <div className="rounded-2xl rounded-bl-sm bg-white p-4 space-y-3 text-[#202824]">
          <p className="text-xs sm:text-sm leading-relaxed">
            I found approved listings matching your budget and commute preferences toward{" "}
            <strong>ITPL Whitefield</strong>. Here are top verified matches from the database:
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {picks.map((r) => (
              <Link
                key={r.property._id}
                href={`/properties/${r.property._id}?anchor=demo_itpl_whitefield&mode=metro`}
                className="group rounded-xl border border-[#e3dccb] bg-[#fbf9f4] p-2.5 hover:border-[#102c26] transition-colors space-y-2"
              >
                <div className="relative h-24 rounded-lg overflow-hidden bg-[#ebe6d8]">
                  <Image
                    src={r.property.images[0]?.url || "/images/properties/living-modern-1.jpg"}
                    alt={r.property.title}
                    fill
                    sizes="220px"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div>
                  <div className="font-display text-xs font-bold text-[#102c26] line-clamp-1">
                    {r.property.title}
                  </div>
                  <div className="text-[11px] text-[#5c665f]">{r.property.locality} · {r.property.bhk} BHK</div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="font-extrabold text-[#102c26] tabular-nums">
                      {formatINR(r.cost.trueMonthlyCost)}/mo
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[#8c5420] font-semibold text-[11px]">
                      <Clock className="h-3 w-3" /> {formatMinutes(r.commute.durationMinutes)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
