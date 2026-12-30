import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Calculator, Compass, ShieldCheck, Sparkles, TrainFront, Users } from "lucide-react";
import { Badge, Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "About TrueStay",
  description:
    "Learn how TrueStay helps Bengaluru renters discover homes based on real monthly cost — rent, maintenance, parking, and daily commute.",
};

const PILLARS = [
  {
    icon: Calculator,
    title: "Deterministic True Cost Engine",
    desc: "We never ask an LLM to guess your rent math. Round-trip commute fares, maintenance, and parking are calculated deterministically on the server with visible assumptions.",
  },
  {
    icon: TrainFront,
    title: "Bengaluru Commute First",
    desc: "Start with ITPL Whitefield, RMZ Ecospace, Manyata, Electronic City, or your college campus — not an arbitrary pin on a map.",
  },
  {
    icon: Sparkles,
    title: "Grounded Multi-Agent AI",
    desc: "TrueStay AI orchestrates search, commute, cost, ranking, and recommendation tools strictly over verified database listings — never fabricated homes or prices.",
  },
  {
    icon: ShieldCheck,
    title: "Transparent & Verified Workflow",
    desc: "Every owner listing passes admin review before appearing publicly. Sponsored listings are always clearly marked and simulated demo data is honestly labelled.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16 space-y-14">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-[32px] bg-[#102c26] text-white p-8 sm:p-14 grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5 relative z-10">
          <Badge variant="lime">About TrueStay</Badge>
          <h1
            className="font-display font-extrabold tracking-tight leading-[1.03]"
            style={{ fontSize: "clamp(2rem, 4.6vw, 3.6rem)" }}
          >
            Rent is only <span className="text-[#d8f36a]">half the story.</span>
          </h1>
          <p className="text-sm sm:text-base text-[#d4ded8] leading-relaxed max-w-xl">
            Renters in Bengaluru routinely sign leases for cheaper apartments far from work or college, only to spend
            ₹4,000–₹6,000 extra every month and 30+ hours in traffic. TrueStay flips home search around: start with
            your daily destination and compare the <strong>True Monthly Cost</strong> before you sign.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/search"
              className="inline-flex items-center gap-2 rounded-full bg-[#d8f36a] px-6 py-3 text-sm font-bold text-[#102c26] hover:bg-[#cbe952] transition-colors"
            >
              Explore Homes
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
            >
              Contact Us
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 relative h-64 sm:h-80 rounded-[24px] overflow-hidden border border-white/15">
          <Image
            src="/images/hero/locality-whitefield.jpg"
            alt="Modern Bengaluru residential skyline"
            fill
            sizes="(max-width: 1024px) 100vw, 40vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#102c26]/70 via-transparent to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-[#102c26]/85 backdrop-blur-md border border-white/15 p-3.5 text-xs">
            <div className="text-[#d8f36a] font-bold uppercase tracking-wider text-[10px]">Formula</div>
            <div className="font-semibold text-white mt-0.5">
              True Cost = Rent + (One-Way Fare × 2 × Days) + Maintenance + Parking
            </div>
          </div>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#8c5420]">Why We Built It</span>
          <h2 className="font-display text-3xl font-extrabold text-[#102c26]">
            Practical math meets modern property tech.
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-6 rounded-[24px] space-y-3 hover:border-[#102c26]/30 transition-colors">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#e6eee9] text-[#102c26]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#102c26]">{item.title}</h3>
                <p className="text-sm text-[#5c665f] leading-relaxed">{item.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Built for Three Roles */}
      <section className="rounded-[28px] border border-[#dfd8c7] bg-white p-7 sm:p-10 space-y-6">
        <div className="flex items-center gap-2 text-[#102c26]">
          <Users className="h-5 w-5" />
          <h2 className="font-display text-2xl font-extrabold">One platform for everyone involved</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3 text-sm">
          <div className="rounded-2xl bg-[#f5f2e9] p-5 space-y-1.5">
            <div className="font-display font-bold text-[#102c26]">Renters</div>
            <p className="text-xs text-[#5c665f] leading-relaxed">
              Search by commute anchor, compare up to 4 homes side by side, chat with verified owners, pay monthly rent with HRA-style receipts, and use TrueStay AI.
            </p>
          </div>
          <div className="rounded-2xl bg-[#f5f2e9] p-5 space-y-1.5">
            <div className="font-display font-bold text-[#102c26]">Property Owners</div>
            <p className="text-xs text-[#5c665f] leading-relaxed">
              List properties for approval, collect rent into an Owner Wallet, send monthly invoices, manage tenant messages, and run clearly labelled Sponsored Ads.
            </p>
          </div>
          <div className="rounded-2xl bg-[#f5f2e9] p-5 space-y-1.5">
            <div className="font-display font-bold text-[#102c26]">Admins</div>
            <p className="text-xs text-[#5c665f] leading-relaxed">
              Moderate listings and ads, manage accounts, resolve Help Desk tickets, audit rent ledgers, monitor sanitized API logs, and run repeatable benchmarks.
            </p>
          </div>
        </div>
      </section>

      {/* Academic Transparency Note */}
      <Card className="p-6 rounded-[24px] border-[#e5c9a8] bg-[#f7ebde]/65 flex flex-col sm:flex-row items-start gap-4">
        <Compass className="h-6 w-6 text-[#8c5420] shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs sm:text-sm text-[#6f4219] leading-relaxed">
          <strong className="text-[#102c26]">Academic Project Transparency:</strong> TrueStay is a full-stack Next.js
          college mini-project focused on Bengaluru rental discovery. Seeded property listings, demo commute estimates,
          online checkout payments, wallet top-ups, and HRA-format receipts are simulated for demonstration and clearly
          labelled inside the interface.
        </div>
      </Card>
    </div>
  );
}
