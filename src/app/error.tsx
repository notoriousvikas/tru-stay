"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f5f2e9] px-6 text-center space-y-5">
      <div className="font-display text-2xl font-extrabold tracking-[-0.045em] text-[#102c26]">
        tru<span className="text-[#c88b52]">-</span>stay<span className="ml-[1px] inline-block h-1.5 w-1.5 rounded-full bg-[#102c26]" />
      </div>
      <div className="space-y-2 max-w-md">
        <h1 className="font-display text-2xl font-bold text-[#102c26]">Something went wrong</h1>
        <p className="text-sm text-[#5c665f] leading-relaxed">
          We hit an unexpected issue loading this view. Your saved data is safe.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={reset} size="lg" variant="lime">
          <RotateCcw className="h-4 w-4" /> Try Again
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">Go Home</Link>
        </Button>
      </div>
    </div>
  );
}
