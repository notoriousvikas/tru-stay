import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f5f2e9] px-6 text-center space-y-6">
      <div className="font-display text-2xl font-extrabold tracking-[-0.045em] text-[#102c26]">
        tru<span className="text-[#c88b52]">-</span>stay<span className="ml-[1px] inline-block h-1.5 w-1.5 rounded-full bg-[#102c26]" />
      </div>
      <div className="space-y-2 max-w-md">
        <div className="font-display text-7xl font-extrabold text-[#102c26] tracking-tight leading-none">
          404
        </div>
        <h1 className="font-display text-2xl font-bold text-[#102c26]">This listing wandered off</h1>
        <p className="text-sm text-[#5c665f] leading-relaxed">
          The page or property you requested doesn&apos;t exist or may have been archived by its owner.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button asChild size="lg" variant="lime">
          <Link href="/search">
            <Search className="h-4 w-4" /> Explore Homes
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">
            Back Home <ArrowUpRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
