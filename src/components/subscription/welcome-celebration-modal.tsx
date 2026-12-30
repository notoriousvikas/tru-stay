"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { motion } from "framer-motion";
import { ArrowUpRight, CheckCircle2, Crown, MessageSquare, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/card";
import { formatTimestamp } from "@/lib/utils";

const CONFETTI = [
  { x: -120, y: -90, r: 45, c: "#d8f36a", d: 0 },
  { x: -70, y: -115, r: -30, c: "#c88b52", d: 0.05 },
  { x: -20, y: -125, r: 60, c: "#f5f2e9", d: 0.08 },
  { x: 40, y: -120, r: -50, c: "#d8f36a", d: 0.03 },
  { x: 95, y: -95, r: 35, c: "#c88b52", d: 0.07 },
  { x: 130, y: -60, r: -25, c: "#d8f36a", d: 0.09 },
  { x: -135, y: -40, r: 20, c: "#f5f2e9", d: 0.06 },
  { x: 110, y: 20, r: 40, c: "#f5f2e9", d: 0.1 },
  { x: -105, y: 25, r: -40, c: "#d8f36a", d: 0.11 },
  { x: 10, y: -105, r: 15, c: "#d8f36a", d: 0.02 },
];

export function SubscriptionWelcomeModal({
  open,
  planName,
  paymentRef,
  expiresAt,
  isOwner,
  onStartChat,
  onExplore,
}: {
  open: boolean;
  planName: string;
  paymentRef?: string;
  expiresAt?: string;
  isOwner: boolean;
  onStartChat: () => void;
  onExplore: () => void;
}) {
  const perks = isOwner
    ? [
        "Direct replying & messaging with interested renters unlocked",
        "Full unread inquiry alerts in your Owner Messages inbox",
        "Unlimited approved listings & live view/save analytics",
      ]
    : [
        "Direct Renter ↔ Owner chat unlocked on every approved listing",
        "Unlimited saved homes & saved search presets",
        "Compare up to 4 homes + full multi-agent tru-stay AI",
      ];

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onExplore()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-[#102c26]/65 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[101] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[28px] border border-[#d8f36a]/40 bg-[#102c26] p-7 text-white shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
          {/* Confetti Sparkle Burst */}
          <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-16 h-0 w-0">
            {CONFETTI.map((p, i) => (
              <motion.span
                key={i}
                initial={{ x: 0, y: 0, opacity: 1, scale: 0, rotate: 0 }}
                animate={{ x: p.x, y: p.y, opacity: [1, 1, 0], scale: [0, 1.2, 0.7], rotate: p.r * 3 }}
                transition={{ duration: 1.2, delay: p.d, ease: [0.22, 1, 0.36, 1] }}
                className="absolute block h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: p.c }}
              />
            ))}
          </div>

          <div className="relative z-10 text-center space-y-5">
            <motion.div
              initial={{ scale: 0.4, rotate: -15, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 280, damping: 18 }}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#d8f36a] text-[#102c26] shadow-[0_0_32px_rgba(216,243,106,0.45)]"
            >
              <Crown className="h-8 w-8" />
            </motion.div>

            <div className="space-y-2">
              <Badge variant="lime" className="text-[10px]">
                <Sparkles className="h-3 w-3" />
                Membership Activated
              </Badge>
              <Dialog.Title className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Welcome to <span className="text-[#d8f36a]">{planName}</span>!
              </Dialog.Title>
              <Dialog.Description className="text-xs text-[#c7d3cc] leading-relaxed">
                Your simulated demo payment succeeded — all premium features are now unlocked on your account.
              </Dialog.Description>
            </div>

            <ul className="space-y-2.5 rounded-2xl border border-white/12 bg-white/8 p-4 text-left text-xs text-[#e6eee9]">
              {perks.map((perk) => (
                <li key={perk} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#d8f36a] shrink-0 mt-0.5" />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>

            {(paymentRef || expiresAt) && (
              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#9cb0a5]">
                {paymentRef && <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono">Ref: {paymentRef}</span>}
                {expiresAt && <span>Valid until {formatTimestamp(expiresAt)}</span>}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <Button variant="lime" size="lg" onClick={onStartChat} className="w-full">
                <MessageSquare className="h-4 w-4" />
                Start Chatting
              </Button>
              <Button variant="glass" size="lg" onClick={onExplore} className="w-full">
                Explore Homes
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
