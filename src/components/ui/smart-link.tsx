"use client";

import Link, { type LinkProps } from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { prefetchJsonOnHover } from "@/lib/cache/client-cache";

interface SmartLinkProps extends LinkProps, Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> {
  /** Optional API JSON endpoint to warm up only when hovered/focused */
  prefetchApiUrl?: string;
}

/**
 * Hover-only prefetching Link.
 * Avoids eager viewport prefetch storms while warming the exact route bundle
 * AND optional public JSON endpoint the instant the user hovers or focuses.
 */
export function SmartLink({
  href,
  prefetchApiUrl,
  onMouseEnter,
  onFocus,
  children,
  ...rest
}: SmartLinkProps) {
  const router = useRouter();
  const warmedRef = useRef(false);

  const warm = () => {
    if (warmedRef.current) return;
    warmedRef.current = true;
    const target = typeof href === "string" ? href : href.pathname || "/";
    if (target.startsWith("/")) {
      router.prefetch(target);
    }
    if (prefetchApiUrl) {
      prefetchJsonOnHover(prefetchApiUrl);
    }
  };

  return (
    <Link
      href={href}
      prefetch={false}
      onMouseEnter={(e) => {
        warm();
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        warm();
        onFocus?.(e);
      }}
      {...rest}
    >
      {children}
    </Link>
  );
}
