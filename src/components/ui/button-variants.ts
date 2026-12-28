import { cva } from "class-variance-authority"

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 min-w-0 max-w-full whitespace-normal text-center [overflow-wrap:anywhere] [&_span]:min-w-0 rounded-md text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        "destructive-soft":
          "border border-destructive/20 bg-destructive/10 text-destructive hover:bg-destructive/15",
        outline:
          "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
        invert:
          "bg-zinc-900 text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200",
      },
      size: {
        xs: "min-h-7 rounded-md px-2.5 text-xs [&_svg]:size-3.5",
        sm: "min-h-9 rounded-md px-3",
        default: "min-h-10 px-4 py-2",
        lg: "min-h-11 rounded-md px-8",
        "icon-xs": "size-7 shrink-0 rounded-md [&_svg]:size-3.5",
        "icon-sm": "size-9 shrink-0 rounded-md",
        icon: "size-10 shrink-0",
        "icon-lg": "size-11 shrink-0 rounded-md [&_svg]:size-5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)
