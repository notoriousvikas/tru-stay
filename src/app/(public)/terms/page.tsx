import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Terms of service, demo payment disclosures, Sponsored Ads policy, and usage rules for tru-stay Bengaluru.",
};

const SECTIONS = [
  {
    title: "1. Platform Purpose & Academic Demo Scope",
    body: "tru-stay is a full-stack web application designed to help renters in Bengaluru estimate and compare the True Monthly Cost of residential rentals (rent, maintenance, parking, and commute). Seeded listings, sample routes, and demo accounts are fictional academic data clearly marked inside the interface and must not be treated as real, currently available leases.",
  },
  {
    title: "2. User Accounts & Roles",
    body: "Users may register publicly as either a Renter or a Property Owner. Administrator accounts cannot be created through public registration. You are responsible for keeping your credentials secure and providing accurate information. Accounts may be suspended or deactivated by an administrator for misuse, spam, or policy violations.",
  },
  {
    title: "3. True Monthly Cost Estimates & AI Recommendations",
    body: "All True Monthly Cost calculations are executed deterministically using stated assumptions (transport mode, commuting days per month, fuel price, mileage, and maintenance). Estimated fares and demo travel times are not live carrier quotes. Best Value Scores (0–100) are recommendation heuristics, not scientifically validated or legally binding ratings. tru-stay AI only summarizes verified database records and does not guarantee property availability or pricing.",
  },
  {
    title: "4. Listings, Moderation & Ownership",
    body: "Property Owners may only create, edit, archive, or promote their own listings. Owners may not approve their own submissions — every listing must pass administrator review before appearing publicly. Misleading, duplicate, fraudulent, or inappropriate listings may be rejected or removed with a recorded reason.",
  },
  {
    title: "5. Simulated Payments, Wallet & HRA-Style Receipts",
    body: "All online subscription checkouts, rent payments (UPI, Card, NetBanking), Owner Wallet top-ups, and demo withdrawals in this build operate in simulated demo mode. No real bank accounts, UPI handles, or cards are charged. Receipts stamped as demo records are strictly for demonstration and are not valid tax-filing documents.",
  },
  {
    title: "6. Sponsored Ads Policy",
    body: "Property Owners may promote admin-approved listings using their Owner Wallet balance. Active Sponsored listings appear at the top of Search results and Featured Homes and are always visibly labelled as “Sponsored.” tru-stay tracks impressions and clicks accurately and allows owners and administrators to pause or end campaigns at any time.",
  },
  {
    title: "7. Direct Messaging & Help Desk Conduct",
    body: "Direct Renter ↔ Owner chat requires an active subscription plan to reduce spam and keep inquiries verified. Users agree not to share abusive content, phishing links, or unlawful requests via messaging or Help Desk tickets. Support disputes regarding rent or deposits may include receipt references for faster review.",
  },
  {
    title: "8. Privacy, Cookies & Security",
    body: "Authentication uses signed HTTP-only JWT cookies protected by same-origin CSRF checks, bcrypt password hashing, and rate limiting on sensitive endpoints. We do not expose API secrets to browsers or publicly cache private user data.",
  },
  {
    title: "9. Limitation of Liability",
    body: "tru-stay provides discovery, cost modeling, and communication tooling “as is” without warranties of uninterrupted service or lease outcome. Always physically inspect a property, verify legal ownership documents, and execute a formal rental agreement before transferring real money outside this demo application.",
  },
  {
    title: "10. Contact & Updates",
    body: "These Terms & Conditions may be updated as platform features evolve. Questions or concerns can be sent anytime through our Contact page or via your dashboard Help Desk.",
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16 space-y-8">
      <div className="space-y-3">
        <Badge variant="muted">Legal & Transparency</Badge>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#102c26]">
          Terms & Conditions
        </h1>
        <p className="text-sm text-[#5c665f]">
          Last updated: December 30, 2026 · Effective for tru-stay Bengaluru web platform.
        </p>
      </div>

      <Card className="p-6 sm:p-10 rounded-[28px] border-[#dfd8c7] bg-white space-y-7">
        {SECTIONS.map((s) => (
          <section key={s.title} className="space-y-2 border-b last:border-b-0 border-[#f0eadb] pb-6 last:pb-0">
            <h2 className="font-display text-lg font-bold text-[#102c26]">{s.title}</h2>
            <p className="text-sm text-[#4a544d] leading-relaxed">{s.body}</p>
          </section>
        ))}

        <div className="rounded-2xl bg-[#f5f2e9] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-[#5c665f]">Have questions about these terms or demo data?</span>
          <div className="flex gap-2">
            <Link
              href="/about"
              className="rounded-full border border-[#dfd8c7] bg-white px-4 py-1.5 font-bold text-[#102c26] hover:bg-[#ebe6d8]"
            >
              About Us
            </Link>
            <Link
              href="/contact"
              className="rounded-full bg-[#102c26] px-4 py-1.5 font-bold text-[#d8f36a] hover:bg-[#1a4037]"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
