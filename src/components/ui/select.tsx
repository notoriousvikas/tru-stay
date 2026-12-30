"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
}

interface StyledSelectProps {
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  icon?: React.ReactNode;
  variant?: "default" | "hero" | "compact";
  className?: string;
  disabled?: boolean;
  "aria-label"?: string;
}

/**
 * Custom accessible Select built on Radix UI.
 * Replaces harsh OS-default blue <select> dropdowns with TrueStay's
 * Forest Green / Electric Lime / Warm Ivory design language.
 */
export function StyledSelect({
  id,
  value,
  onValueChange,
  options,
  placeholder = "Select an option",
  icon,
  variant = "default",
  className,
  disabled,
  "aria-label": ariaLabel,
}: StyledSelectProps) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        className={cn(
          "group flex w-full items-center justify-between gap-2 text-left transition-all outline-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
          variant === "default" &&
            "h-10 rounded-xl border border-[#d5cdba] bg-white px-3.5 text-sm font-medium text-[#102c26] hover:border-[#102c26]/50 focus-visible:ring-2 focus-visible:ring-[#102c26]",
          variant === "compact" &&
            "h-9 rounded-full border border-[#d5cdba] bg-white px-3.5 text-xs font-semibold text-[#102c26] hover:border-[#102c26]/50 focus-visible:ring-2 focus-visible:ring-[#102c26]",
          variant === "hero" &&
            "h-7 rounded-lg bg-transparent px-0 text-sm font-semibold text-white hover:text-[#d8f36a] focus-visible:ring-1 focus-visible:ring-[#d8f36a]",
          className
        )}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {icon && <span className="shrink-0 opacity-80">{icon}</span>}
          <SelectPrimitive.Value placeholder={placeholder} />
        </span>
        <SelectPrimitive.Icon asChild>
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180",
              variant === "hero" ? "text-white/75" : "text-[#5c665f]"
            )}
          />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          className="z-[90] max-h-80 min-w-[var(--radix-select-trigger-width)] max-w-[min(92vw,440px)] overflow-hidden rounded-2xl border border-white/75 bg-white/88 backdrop-blur-md p-1.5 shadow-[0_20px_50px_rgba(16,44,38,0.16),inset_0_1px_0_rgba(255,255,255,0.9)]"
        >
          <SelectPrimitive.ScrollUpButton className="flex items-center justify-center py-1 text-[#5c665f]">
            <ChevronUp className="h-4 w-4" />
          </SelectPrimitive.ScrollUpButton>

          <SelectPrimitive.Viewport className="p-0.5 space-y-0.5">
            {options.map((opt) => (
              <SelectPrimitive.Item
                key={opt.value}
                value={opt.value}
                className="relative flex w-full cursor-pointer select-none items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm text-[#202824] outline-none transition-colors data-[highlighted]:bg-[#e6eee9] data-[highlighted]:text-[#102c26] data-[state=checked]:bg-[#102c26] data-[state=checked]:text-white"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <SelectPrimitive.ItemText>
                      <span className="font-semibold leading-snug">{opt.label}</span>
                    </SelectPrimitive.ItemText>
                    {opt.badge && (
                      <span className="rounded-full bg-[#d8f36a] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#102c26] shrink-0">
                        {opt.badge}
                      </span>
                    )}
                  </div>
                  {opt.description && (
                    <div className="text-[11px] opacity-70 truncate mt-0.5">{opt.description}</div>
                  )}
                </div>

                <SelectPrimitive.ItemIndicator className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#d8f36a] text-[#102c26]">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>

          <SelectPrimitive.ScrollDownButton className="flex items-center justify-center py-1 text-[#5c665f]">
            <ChevronDown className="h-4 w-4" />
          </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
