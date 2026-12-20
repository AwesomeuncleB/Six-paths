import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { LoaderCircle } from "lucide-react"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "focus-ring inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-card text-base font-semibold whitespace-nowrap transition-colors disabled:pointer-events-none aria-busy:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: "bg-gold text-ink hover:bg-gold-light disabled:bg-cream-2 disabled:text-text-muted",
        destructive: "bg-danger text-white hover:bg-error disabled:bg-cream-2 disabled:text-text-muted",
        outline: "border border-line-input bg-surface text-text hover:border-text disabled:text-text-muted",
        "outline-dark": "border border-line-input text-white hover:border-gold",
        secondary: "bg-cream-2 text-text hover:bg-line",
        ghost: "font-normal text-text hover:bg-cream-2",
        link: "font-normal text-gold-dark underline underline-offset-4 hover:text-text",
      },
      size: {
        default: "h-11 px-4",
        xs: "h-6 px-2 text-sm",
        sm: "h-8 px-3 text-sm",
        lg: "h-12 px-6",
        icon: "size-11",
        "icon-xs": "size-6",
        "icon-sm": "size-8",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  loading = false,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    /** Shows a spinner over the text, so the width stays the same. Not for asChild. */
    loading?: boolean
  }) {
  const cls = cn(buttonVariants({ variant, size }), loading && "relative", className)
  if (asChild) return <Slot.Root data-slot="button" className={cls} {...props}>{children}</Slot.Root>
  return (
    <button data-slot="button" data-variant={variant} data-size={size} className={cls} aria-busy={loading || undefined} {...props} disabled={props.disabled || loading}>
      {loading ? <><span className="inline-flex items-center gap-2 opacity-0">{children}</span><LoaderCircle aria-hidden className="absolute animate-spin" /></> : children}
    </button>
  )
}

export { Button, buttonVariants }
