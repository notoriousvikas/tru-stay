import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-xl border border-[#d5cdba] bg-white px-3.5 py-2 text-sm text-[#202824] placeholder:text-[#869089] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#102c26] focus-visible:border-[#102c26] disabled:cursor-not-allowed disabled:opacity-50 transition-shadow",
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      className={cn(
        "flex min-h-[96px] w-full rounded-xl border border-[#d5cdba] bg-white px-3.5 py-2.5 text-sm text-[#202824] placeholder:text-[#869089] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#102c26] focus-visible:border-[#102c26] disabled:cursor-not-allowed disabled:opacity-50 transition-shadow",
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";

export const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label
      ref={ref}
      className={cn("text-[11px] font-bold uppercase tracking-[0.08em] text-[#5c665f]", className)}
      {...props}
    />
  )
);
Label.displayName = "Label";
