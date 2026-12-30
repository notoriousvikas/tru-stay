import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#102c26] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]",
  {
    variants: {
      variant: {
        default: "bg-[#102c26] text-[#f5f2e9] hover:bg-[#1a4037] shadow-sm",
        lime: "bg-[#d8f36a] text-[#102c26] hover:bg-[#cbe952] shadow-sm",
        secondary: "bg-[#ebe6d8] text-[#102c26] hover:bg-[#dfd8c7]",
        outline: "border border-[#d5cdba] bg-white text-[#202824] hover:bg-[#fbf9f4] hover:border-[#102c26]/40",
        glass: "border border-white/25 bg-[#102c26]/45 text-white backdrop-blur-md hover:bg-[#102c26]/70",
        ghost: "text-[#202824] hover:bg-[#ebe6d8]/70",
        navy: "bg-[#102c26] text-[#d8f36a] hover:bg-[#1a4037]",
        destructive: "bg-[#b42318] text-white hover:bg-[#912018]",
        link: "text-[#102c26] underline-offset-4 hover:underline p-0 h-auto",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-8.5 px-3.5 text-xs",
        lg: "h-12 px-7 text-sm sm:text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  }
);
Button.displayName = "Button";
