import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowUpRight,
  Clock,
  MapPin,
  TrendingDown,
} from "lucide-react";
import { BENGALURU_ANCHORS } from "@/lib/constants";
import { searchAndRankProperties } from "@/lib/db/property-service";
import { Navbar } from "@/components/layout/navbar";
import { HeroSearchBox } from "@/components/search/hero-search-box";
import { FeaturedHomeCard } from "@/components/property/featured-home-card";
import { WhyTrueStayComparison } from "@/components/landing/why-truestay-comparison";
import { AIDiscoveryShowcase } from "@/components/landing/ai-discovery-showcase";
import { HowItWorksLightning } from "@/components/landing/how-it-works-lightning";
import { HeroPersonalizedHeader } from "@/components/landing/hero-personalized-header";
import { ClosingCtaContent } from "@/components/landing/closing-cta-content";
import { FadeInUp, HeroStagger } from "@/components/motion/reveal";
import {
  BengaluruTickerStrip,
  HeroParallaxImage,
  ScrollProgressBar,
  StaggerGrid,
  StaggerItem,
} from "@/components/motion/scroll-effects";
import {
  HeroFloatingPlane,
  IsometricSkylineAccent,
  TiltCard3D,
} from "@/components/motion/tilt-3d";
import { Badge, Skeleton } from "@/components/ui/card";
import { formatINR, formatMinutes } from "@/lib/utils";

const InteractiveCostCalculator = dynamic(
  () =>
    import("@/components/landing/interactive-cost-calculator").then(
      (m) => m.InteractiveCostCalculator
    ),
  { loading: () => <Skeleton className="h-96 w-full rounded-[32px]" /> }
);

export const revalidate = 60;

const LOCALITY_PHOTOS: Record<string, string> = {
  Whitefield: "/images/hero/locality-whitefield.jpg",
  "HSR Layout": "/images/hero/locality-hsr.jpg",
  Bellandur: "/images/hero/cta-architecture-night.jpg",
  Marathahalli: "/images/properties/exterior-society-6.jpg",
  "BTM Layout": "/images/properties/balcony-greenery-7.jpg",
  "Electronic City": "/images/properties/living-modern-1.jpg",
};

export default async function LandingPage() {
  const allRanked = await searchAndRankProperties({
    anchor: BENGALURU_ANCHORS[0],
    mode: "metro",
    limit: 50,
    sortBy: "best_value",
    includeOverBudget: true,
  });

  const featuredHomes = allRanked.items.slice(0, 6);
  const aiPicks = allRanked.items
    .filter((i) => i.cost.trueMonthlyCost <= 25000)
    .slice(0, 2);

  // Compute genuine Best Value Neighborhood averages from dataset
  const targetLocalities = [
    "Whitefield",
    "HSR Layout",
    "Bellandur",
    "Marathahalli",
    "BTM Layout",
    "Electronic City",
  ];
  const neighborhoodStats = targetLocalities.map((loc) => {
    const group = allRanked.items.filter((i) => i.property.locality === loc);
    const avgTrueCost = group.length
      ? Math.round(group.reduce((s, x) => s + x.cost.trueMonthlyCost, 0) / group.length)
      : 0;
    const avgCommute = group.length
      ? Math.round(group.reduce((s, x) => s + x.commute.durationMinutes, 0) / group.length)
      : 0;
    return {
      locality: loc,
      count: group.length,
      avgTrueCost,
      avgCommute,
      image: LOCALITY_PHOTOS[loc] || "/images/properties/exterior-society-6.jpg",
    };
  });

  return (
    <div className="bg-[#f5f2e9] text-[#202824]">
      <ScrollProgressBar />
      {/* =========================================================
          CINEMATIC FRAMED HERO (Inspired by reference composition)
         ========================================================= */}
      <section className="px-2 pt-2 pb-4 sm:px-4 sm:pt-3">
        <div className="relative mx-auto flex min-h-[88vh] max-w-[1480px] flex-col justify-between overflow-hidden rounded-[28px] sm:rounded-[36px] border-2 border-[#fbf9f4] bg-[#102c26] shadow-[0_24px_70px_rgba(16,44,38,0.22)]">
          {/* Optimized Priority Hero Background Image with subtle scroll parallax */}
          <HeroParallaxImage>
            <Image
              src="/images/hero/cta-architecture-night.jpg"
              alt="Modern Bengaluru residential apartment architecture surrounded by lush greenery at twilight"
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
          </HeroParallaxImage>

          {/* Layered Forest-Green & Charcoal Scrim for crisp white typography */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#102c26]/72 via-[#102c26]/42 to-[#0b1f1a]/88" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(10,28,23,0.45)_100%)]" />

          {/* Floating Hero Navbar integrated inside frame */}
          <Navbar variant="hero" />

          {/* Center Editorial Headline + Role-Personalized Quick Actions */}
          <div className="relative z-20 mx-auto w-full max-w-6xl px-4 py-10 sm:px-8 flex flex-col items-center text-center">
            <HeroStagger delay={0.08}>
              <HeroPersonalizedHeader />
            </HeroStagger>

            {/* Floating Illustrative Cards (3D pointer-tracked depth plane) */}
            <HeroFloatingPlane className="mt-6 sm:mt-8 w-full max-w-5xl">
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 text-left relative">
              {/* Subtle connecting route SVG on large desktop */}
              <svg
                className="hidden lg:block pointer-events-none absolute -top-4 left-0 right-0 h-16 w-full opacity-55"
                viewBox="0 0 1000 60"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M 180 30 Q 410 4, 620 34 T 870 26"
                  stroke="#d8f36a"
                  strokeWidth="1.5"
                  strokeDasharray="6 6"
                />
              </svg>

              {/* Floating Card 1: Best Value Home */}
              <div className="animate-float-slow rounded-2xl border border-white/25 bg-[#102c26]/55 backdrop-blur-md p-3.5 text-white shadow-xl flex items-center gap-3">
                <div className="relative h-12 w-12 rounded-xl overflow-hidden shrink-0 border border-white/20">
                  <Image
                    src="/images/properties/living-modern-1.jpg"
                    alt="Best Value Home"
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#d8f36a]">
                    Best Value · Example
                  </div>
                  <div className="text-xs font-bold truncate">HSR Layout · 2 BHK</div>
                  <div className="text-[11px] text-white/80 tabular-nums">₹18,500/mo · 28 min</div>
                </div>
              </div>

              {/* Floating Card 2: Monthly Savings */}
              <div className="animate-float-delayed rounded-2xl border border-white/25 bg-[#f5f2e9]/95 backdrop-blur-md p-3.5 text-[#102c26] shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5c665f]">
                    Monthly savings
                  </span>
                  <TrendingDown className="h-4 w-4 text-[#166534]" />
                </div>
                <div className="font-display text-2xl font-extrabold tabular-nums mt-0.5">₹3,200</div>
                <div className="text-[11px] text-[#5c665f]">Compared to far-rent option</div>
              </div>

              {/* Floating Card 3: Workplace Anchor */}
              <div className="animate-float-slow rounded-2xl border border-white/25 bg-[#102c26]/55 backdrop-blur-md p-3.5 text-white shadow-xl">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#d8f36a]">
                  <MapPin className="h-3.5 w-3.5" />
                  Your Workplace
                </div>
                <div className="text-sm font-bold mt-1">Manyata Tech Park</div>
                <div className="text-[11px] text-white/75">Connected via route matrix</div>
              </div>

              {/* Floating Card 4: True Monthly Cost */}
              <div className="animate-float-delayed rounded-2xl border border-[#d8f36a]/50 bg-[#102c26]/75 backdrop-blur-md p-3.5 text-white shadow-xl">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#d8f36a]">
                  True Monthly Cost
                </div>
                <div className="font-display text-2xl font-extrabold tabular-nums mt-0.5">₹21,400</div>
                <div className="text-[11px] text-white/80">Rent + Transport (Illustrative)</div>
              </div>
            </div>
            </HeroFloatingPlane>
          </div>

          {/* Bottom Floating Search Dock */}
          <div className="relative z-30 mx-auto w-full max-w-5xl px-3 pb-4 sm:px-6 sm:pb-6">
            <HeroStagger delay={0.3}>
              <HeroSearchBox />
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-2 text-[11px] text-white/80">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium text-white/65">Quick anchors:</span>
                  {BENGALURU_ANCHORS.slice(0, 4).map((a) => (
                    <Link
                      key={a.placeId}
                      href={`/search?anchor=${a.placeId}&mode=metro`}
                      className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 hover:bg-[#d8f36a] hover:text-[#102c26] hover:border-[#d8f36a] transition-colors"
                    >
                      {a.shortName}
                    </Link>
                  ))}
                </div>
                <span className="rounded-full bg-[#c88b52]/25 border border-[#c88b52]/40 px-2.5 py-0.5 text-[#f7ebde]">
                  {allRanked.routeMode === "demo_estimate"
                    ? "Demo Mode · Simulated commute estimates"
                    : "Live Google Maps Routes"}
                </span>
              </div>
            </HeroStagger>
          </div>
        </div>
      </section>

      {/* Infinite Bengaluru Anchors & Localities Ticker */}
      <BengaluruTickerStrip />

      {/* =========================================================
          SECTION A — WHY TRUESTAY? ("Rent is only half the story.")
         ========================================================= */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <FadeInUp className="space-y-8">
          <div className="max-w-2xl space-y-3">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#8c5420]">
              Why TrueStay?
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#102c26] leading-[1.08]">
              Rent is only half the story.
            </h2>
            <p className="text-base text-[#5c665f] leading-relaxed">
              Two homes with the exact same ₹17,000 monthly outgo can feel worlds apart. Toggle commuting
              days below to see how daily travel silently consumes both your budget and your evenings.
            </p>
          </div>
          <WhyTrueStayComparison />
        </FadeInUp>
      </section>

      {/* =========================================================
          SECTION B — FEATURED APPROVED HOMES (Real DB Data)
         ========================================================= */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-20 space-y-8">
        <FadeInUp className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#102c26]">
              Verified Approved Listings
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102c26]">
              Featured homes near ITPL Whitefield
            </h2>
            <p className="text-sm text-[#5c665f]">
              Calculated for 22 metro commuting days/month. Save or add up to 4 homes to compare.
            </p>
          </div>
          <Link
            href="/search"
            className="inline-flex items-center gap-2 rounded-full bg-[#102c26] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4037] transition-colors"
          >
            Explore all homes
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#d8f36a] text-[#102c26]">
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </FadeInUp>

        <StaggerGrid className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredHomes.map((item) => (
            <StaggerItem key={item.property._id}>
              <FeaturedHomeCard
                item={item}
                anchorPlaceId={allRanked.anchor.placeId}
              />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* =========================================================
          SECTION C — INTERACTIVE COST CALCULATOR
         ========================================================= */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-20">
        <FadeInUp>
          <InteractiveCostCalculator />
        </FadeInUp>
      </section>

      {/* =========================================================
          SECTION D — AI-POWERED DISCOVERY (Dark Forest Full Section)
         ========================================================= */}
      <section className="px-2 sm:px-4 py-6">
        <div className="mx-auto max-w-[1440px] rounded-[32px] bg-[#102c26] px-6 py-16 sm:px-12 lg:py-24 overflow-hidden relative">
          <div className="absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-[#d8f36a]/10 blur-3xl pointer-events-none" />
          <IsometricSkylineAccent className="hidden xl:block absolute -top-6 right-8 opacity-80" />
          <div className="mx-auto max-w-6xl relative z-10">
            <FadeInUp>
              <AIDiscoveryShowcase recommendations={aiPicks.length ? aiPicks : featuredHomes.slice(0, 2)} />
            </FadeInUp>
          </div>
        </div>
      </section>

      {/* =========================================================
          SECTION E — BEST VALUE NEIGHBORHOODS (Bento Grid)
         ========================================================= */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24 space-y-8">
        <FadeInUp className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2 max-w-xl">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#8c5420]">
              Dataset Averages · Anchor: ITPL Whitefield
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102c26]">
              Explore Bengaluru neighborhoods
            </h2>
            <p className="text-sm text-[#5c665f]">
              Computed live from approved listings in the catalog — no hardcoded neighborhood claims.
            </p>
          </div>
          <Link
            href="/areas"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#102c26]/25 bg-white px-5 py-2.5 text-sm font-semibold text-[#102c26] hover:bg-[#102c26] hover:text-white transition-colors"
          >
            View full analytics
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </FadeInUp>

        <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {neighborhoodStats.map((n, idx) => (
            <StaggerItem
              key={n.locality}
              className={idx === 0 || idx === 3 || idx === 5 ? "lg:col-span-2" : ""}
            >
              <TiltCard3D maxTilt={4}>
              <Link
                href={`/areas`}
                className="group relative block overflow-hidden rounded-[26px] bg-[#102c26] h-72"
              >
                <Image
                  src={n.image}
                  alt={`${n.locality} Bengaluru residential neighborhood`}
                  fill
                  sizes={idx === 0 || idx === 3 || idx === 5 ? "(max-width: 1024px) 100vw, 66vw" : "(max-width: 1024px) 50vw, 33vw"}
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#102c26]/92 via-[#102c26]/30 to-transparent" />
                <div className="absolute top-4 left-4">
                  <Badge variant="lime">{n.count} listings</Badge>
                </div>
                <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between text-white">
                  <div>
                    <h3 className="font-display text-2xl font-extrabold leading-tight">{n.locality}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#e6eee9]">
                      <span className="font-semibold tabular-nums">
                        Avg True Cost: {n.avgTrueCost ? formatINR(n.avgTrueCost) : "—"}/mo
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#d8f36a]">
                        <Clock className="h-3.5 w-3.5" />
                        {n.avgCommute ? formatMinutes(n.avgCommute) : "—"}
                      </span>
                    </div>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 backdrop-blur-md text-white group-hover:bg-[#d8f36a] group-hover:text-[#102c26] transition-colors shrink-0">
                    <ArrowUpRight className="h-5 w-5" />
                  </span>
                </div>
              </Link>
              </TiltCard3D>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* =========================================================
          SECTION F — HOW IT WORKS (4-step Connected Workflow)
         ========================================================= */}
      <section id="how-it-works" className="border-y border-[#dfd8c7] bg-[#fbf9f4]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24 space-y-12">
          <FadeInUp className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#102c26]">
              How It Works
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102c26]">
              Four steps to a lease with zero surprises.
            </h2>
          </FadeInUp>

          <HowItWorksLightning />
        </div>
      </section>

      {/* =========================================================
          SECTION G — CINEMATIC FINAL CTA
         ========================================================= */}
      <section className="px-2 py-12 sm:px-4 sm:py-16">
        <div className="relative mx-auto max-w-[1440px] overflow-hidden rounded-[32px] bg-[#102c26] min-h-[420px] flex items-center justify-center text-center">
          <Image
            src="/images/hero/locality-hsr.jpg"
            alt="Leafy modern Bengaluru residential neighborhood"
            fill
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-[#102c26]/78" />
          <ClosingCtaContent />
        </div>
      </section>
    </div>
  );
}
