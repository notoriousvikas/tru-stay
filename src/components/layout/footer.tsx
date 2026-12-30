import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BrandLogo } from "./navbar";
import { ReplayTourButton } from "@/components/onboarding/welcome-tour-modal";

export function Footer() {
  return (
    <footer className="mt-auto bg-[#102c26] text-[#f5f2e9]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <BrandLogo inverted />
            <p className="font-display text-xl font-semibold text-white max-w-sm leading-snug">
              Find your home. Know your <span className="text-[#d8f36a]">real cost.</span>
            </p>
            <p className="max-w-md text-sm text-[#c7d3cc] leading-relaxed">
              tru-stay combines Bengaluru property discovery, deterministic commute cost modeling, and
              grounded AI recommendations so renters never get surprised after signing a lease.
            </p>
            <p className="text-xs text-[#a4b5ab] rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 max-w-md leading-relaxed">
              <strong className="text-[#d8f36a]">Demo Notice:</strong> Seeded properties are fictional academic
              listings. Simulated routes & fares are labelled clearly and never presented as live quotes.
            </p>
          </div>

          <div className="md:col-span-2 space-y-3 text-sm">
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#d8f36a]">Platform</h4>
            <ul className="space-y-2 text-[#d4ded8]">
              <li><Link href="/search" className="hover:text-[#d8f36a] transition-colors">Explore Homes</Link></li>
              <li><Link href="/areas" className="hover:text-[#d8f36a] transition-colors">Neighborhoods</Link></li>
              <li><Link href="/compare" className="hover:text-[#d8f36a] transition-colors">Compare Homes</Link></li>
              <li><Link href="/pricing" className="hover:text-[#d8f36a] transition-colors">Pricing & Plans</Link></li>
              <li><Link href="/about" className="hover:text-[#d8f36a] transition-colors">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-[#d8f36a] transition-colors">Contact Us</Link></li>
              <li><Link href="/terms" className="hover:text-[#d8f36a] transition-colors">Terms & Conditions</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3 text-sm">
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#d8f36a]">Portals</h4>
            <ul className="space-y-2 text-[#d4ded8]">
              <li><Link href="/renter" className="hover:text-[#d8f36a] transition-colors">Renter Hub</Link></li>
              <li><Link href="/renter/payments" className="hover:text-[#d8f36a] transition-colors">Rent Payments</Link></li>
              <li><Link href="/renter/help" className="hover:text-[#d8f36a] transition-colors">Help Desk</Link></li>
              <li><Link href="/owner" className="hover:text-[#d8f36a] transition-colors">Owner Portal</Link></li>
              <li><Link href="/admin" className="hover:text-[#d8f36a] transition-colors">Admin Console</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#d8f36a]">tru-stay AI</h4>
            <p className="text-sm text-[#c7d3cc] leading-relaxed">
              Ask in plain English to compare neighborhoods, switch transport modes, or find budget-safe homes.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/renter/ai"
                className="inline-flex items-center gap-2 rounded-full bg-[#d8f36a] px-4 py-2 text-xs font-bold text-[#102c26] hover:bg-[#cbe952] transition-colors"
              >
                Launch AI Assistant
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <ReplayTourButton />
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-white/12 pt-6 pb-16 sm:pb-6 sm:pr-40 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-[#9cb0a5]">
          <span>© {new Date().getFullYear()} tru-stay Bengaluru • Full-Stack Next.js Project</span>
          <div className="flex items-center gap-4">
            <Link href="/about" className="hover:text-[#d8f36a] transition-colors">About</Link>
            <Link href="/contact" className="hover:text-[#d8f36a] transition-colors">Contact</Link>
            <Link href="/terms" className="hover:text-[#d8f36a] transition-colors">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
