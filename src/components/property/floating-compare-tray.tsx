"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitCompareArrows, X } from "lucide-react";
import { useAppContext } from "@/components/providers/auth-context";
import { Button } from "@/components/ui/button";
import { AnimatePresence, motion } from "framer-motion";

export function FloatingCompareTray() {
  const pathname = usePathname();
  const { compareIds, clearCompare } = useAppContext();
  const hidden = pathname.startsWith("/compare");
  return (
    <AnimatePresence>
      {!hidden && compareIds.length >= 1 && (
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 rounded-full border border-white/15 bg-[#102c26] px-4 py-2 text-white shadow-2xl"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
            <GitCompareArrows className="h-3.5 w-3.5 text-[#d8f36a]" />
            {compareIds.length}/4 selected
          </span>
          {compareIds.length >= 2 && (
            <Button asChild size="sm" variant="lime" className="h-7 px-3 text-[11px]">
              <Link href={`/compare?ids=${compareIds.join(",")}`}>Compare Now</Link>
            </Button>
          )}
          <button
            type="button"
            onClick={clearCompare}
            className="text-white/60 hover:text-white cursor-pointer"
            aria-label="Clear compare selection"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
