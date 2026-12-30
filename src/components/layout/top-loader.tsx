"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Lightweight Electric Lime top navigation progress bar.
 * Activates immediately when clicking any internal link so navigation always feels instant.
 */
export function TopLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);

  // Stop loading once the new route/search settles
  useEffect(() => {
    setLoading(false);
  }, [pathname, searchParams]);

  // Listen for internal link clicks to trigger instant feedback bar
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("http") || href.startsWith("mailto:") || anchor.target === "_blank") return;
      const currentFull = `${window.location.pathname}${window.location.search}`;
      if (href !== currentFull) {
        setLoading(true);
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Safety fallback timeout so loader never gets stuck on cancelled navigations
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 6000);
    return () => clearTimeout(t);
  }, [loading]);

  if (!loading) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-[100] h-[3px] overflow-hidden bg-[#102c26]/20 pointer-events-none"
    >
      <div className="h-full w-1/2 rounded-full bg-[#d8f36a] shadow-[0_0_12px_rgba(216,243,106,0.9)] animate-[truestayBar_1.05s_ease-in-out_infinite]" />
    </div>
  );
}
