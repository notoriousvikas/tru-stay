import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Headphones, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Badge, Card } from "@/components/ui/card";
import { ContactFormClient } from "@/components/contact/contact-form-client";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Get in touch with TrueStay Bengaluru for renter help, owner listings, rent payments, wallet support, or feedback.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16 space-y-10">
      <div className="max-w-2xl space-y-3">
        <Badge variant="lime">Contact TrueStay</Badge>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#102c26]">
          How can we help?
        </h1>
        <p className="text-sm sm:text-base text-[#5c665f] leading-relaxed">
          Have a question about a listing, rent receipt, Owner Wallet, Sponsored Ad, or campus partnership? Send us a
          note below — or open a tracked ticket inside the Help Desk.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7">
          <ContactFormClient />
        </div>

        <div className="lg:col-span-5 space-y-4">
          <Card className="p-6 rounded-[28px] bg-[#102c26] text-white border-[#102c26] space-y-5">
            <h2 className="font-display text-lg font-bold text-white">Direct Channels</h2>
            <div className="space-y-4 text-sm text-[#d4ded8]">
              <div className="flex items-start gap-3">
                <Mail className="h-4 w-4 text-[#d8f36a] shrink-0 mt-1" />
                <div>
                  <div className="font-semibold text-white">Email Support (Demo)</div>
                  <div>support@truestay.demo</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="h-4 w-4 text-[#d8f36a] shrink-0 mt-1" />
                <div>
                  <div className="font-semibold text-white">Helpline (Demo)</div>
                  <div>+91 80 0000 1234</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-[#d8f36a] shrink-0 mt-1" />
                <div>
                  <div className="font-semibold text-white">Bengaluru Office (Illustrative)</div>
                  <div>100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-[#d8f36a] shrink-0 mt-1" />
                <div>
                  <div className="font-semibold text-white">Support Hours</div>
                  <div>Mon–Sat · 9:00 AM – 7:00 PM IST</div>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-5 rounded-[24px] space-y-3">
            <div className="flex items-center gap-2 font-display text-sm font-bold text-[#102c26]">
              <Headphones className="h-4 w-4 text-[#c88b52]" />
              Already signed in?
            </div>
            <p className="text-xs text-[#5c665f] leading-relaxed">
              Use the tracked Help Desk inside your dashboard to attach a rent receipt ID and chat directly with support.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/renter/help"
                className="rounded-full bg-[#102c26] px-4 py-2 text-xs font-bold text-[#d8f36a] hover:bg-[#1a4037] transition-colors"
              >
                Renter Help Desk
              </Link>
              <Link
                href="/owner/help"
                className="rounded-full border border-[#dfd8c7] bg-[#f5f2e9] px-4 py-2 text-xs font-bold text-[#102c26] hover:bg-[#ebe6d8] transition-colors"
              >
                Owner Help Desk
              </Link>
            </div>
          </Card>

          <div className="flex items-start gap-2 text-[11px] text-[#5c665f] px-1">
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-[#166534]" />
            <span>
              By submitting this form, you agree to our{" "}
              <Link href="/terms" className="font-semibold text-[#102c26] underline">
                Terms & Conditions
              </Link>
              . We never sell or share contact details publicly.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
