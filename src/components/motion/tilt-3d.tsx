"use client";

import { useRef, useState } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Tactile 3D cursor-tracked perspective tilt card with subtle specular sheen.
 * GPU-composited transform only — blazing fast and respects prefers-reduced-motion.
 */
export function TiltCard3D({
  children,
  className,
  maxTilt = 6,
  glare = true,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);

  const rotateX = useSpring(rawX, { stiffness: 260, damping: 22 });
  const rotateY = useSpring(rawY, { stiffness: 260, damping: 22 });

  const glareBg = useMotionTemplate`radial-gradient(280px circle at ${glareX}% ${glareY}%, rgba(216,243,106,0.16), transparent 68%)`;

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawY.set((px - 0.5) * maxTilt * 2);
    rawX.set((0.5 - py) * maxTilt * 2);
    glareX.set(px * 100);
    glareY.set(py * 100);
  }

  function handleLeave() {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
  }

  return (
    <div style={{ perspective: 1000 }} className="h-full">
      <motion.div
        ref={ref}
        onMouseEnter={() => setHovered(true)}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={
          reduced
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }
        }
        className={cn("relative h-full will-change-transform rounded-[26px]", className)}
      >
        {children}
        {glare && !reduced && (
          <motion.div
            aria-hidden="true"
            style={{ background: glareBg }}
            animate={{ opacity: hovered ? 1 : 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none absolute inset-0 rounded-[inherit] z-10"
          />
        )}
      </motion.div>
    </div>
  );
}

/**
 * Pure-CSS 3D rotating architectural isometric prisms (zero WebGL overhead).
 * Evokes modern Bengaluru skyline geometry subtly in dark forest green sections.
 */
export function IsometricSkylineAccent({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none select-none relative h-44 w-44", className)}
      style={{ perspective: 800 }}
    >
      <motion.div
        animate={reduced ? undefined : { rotateY: [0, 360] }}
        transition={{ duration: 36, repeat: Infinity, ease: "linear" }}
        style={{ transformStyle: "preserve-3d" }}
        className="relative h-full w-full flex items-center justify-center"
      >
        {/* Outer wireframe architectural frame */}
        <div
          className="absolute h-28 w-28 rounded-2xl border border-[#d8f36a]/28 bg-[#d8f36a]/[0.03]"
          style={{ transform: "rotateX(58deg) rotateZ(45deg) translateZ(26px)" }}
        />
        <div
          className="absolute h-24 w-24 rounded-2xl border border-white/20 bg-white/[0.02]"
          style={{ transform: "rotateX(58deg) rotateZ(45deg) translateZ(0px)" }}
        />
        <div
          className="absolute h-20 w-20 rounded-xl border border-[#c88b52]/35 bg-[#c88b52]/[0.04]"
          style={{ transform: "rotateX(58deg) rotateZ(45deg) translateZ(-26px)" }}
        />
        {/* Vertical light pillar */}
        <div className="absolute h-28 w-[2px] bg-gradient-to-b from-transparent via-[#d8f36a]/55 to-transparent" />
      </motion.div>
    </div>
  );
}

/**
 * Subtle pointer-responsive 3D depth plane for floating hero orbital cards.
 */
export function HeroFloatingPlane({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(rawX, { stiffness: 120, damping: 20 });
  const rotateY = useSpring(rawY, { stiffness: 120, damping: 20 });

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rawY.set(px * 6);
    rawX.set(-py * 5);
  }

  return (
    <div style={{ perspective: 1200 }} onMouseMove={onMove} onMouseLeave={() => { rawX.set(0); rawY.set(0); }} className={className}>
      <motion.div
        style={reduced ? undefined : { rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="w-full h-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}
