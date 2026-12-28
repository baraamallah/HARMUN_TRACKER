import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const alertVariants = cva(
  "group/alert relative w-full min-w-0 rounded-xl border px-4 py-3 text-sm [overflow-wrap:anywhere] has-[>svg:first-child]:grid has-[>svg:first-child]:grid-cols-[1.25rem_minmax(0,1fr)_auto] has-[>svg:first-child]:items-start has-[>svg:first-child]:gap-x-3 [&>svg:first-child]:col-start-1 [&>svg:first-child]:row-start-1 [&>svg:first-child]:mt-0.5 [&>svg:first-child]:size-4 [&>svg:first-child]:shrink-0 [&>svg~*]:col-start-2",
  {
    variants: {
      variant: {
        default:
          "border-border bg-card text-card-foreground [&>svg]:text-foreground",
        info:
          "border-blue-500/30 bg-blue-50/70 text-blue-950 dark:border-blue-500/40 dark:bg-blue-950/35 dark:text-blue-100 [&>svg]:text-blue-600 dark:[&>svg]:text-blue-400",
        success:
          "border-emerald-500/30 bg-emerald-50/70 text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-950/35 dark:text-emerald-100 [&>svg]:text-emerald-600 dark:[&>svg]:text-emerald-400",
        warning:
          "border-amber-500/35 bg-amber-50/75 text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-100 [&>svg]:text-amber-600 dark:[&>svg]:text-amber-400",
        destructive:
          "border-destructive/40 bg-destructive/5 text-destructive dark:border-destructive/50 dark:bg-destructive/10 [&>svg]:text-destructive",
        invert:
          "border-zinc-800 bg-zinc-900 text-zinc-50 dark:border-zinc-200 dark:bg-zinc-100 dark:text-zinc-900 [&>svg]:text-emerald-400 dark:[&>svg]:text-emerald-600",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

const Alert = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>
>(({ className, variant, role = "alert", ...props }, ref) => (
  <div
    ref={ref}
    role={role}
    data-slot="alert"
    className={cn(alertVariants({ variant }), className)}
    {...props}
  />
))
Alert.displayName = "Alert"

const AlertTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h5
    ref={ref}
    data-slot="alert-title"
    className={cn(
      "line-clamp-1 font-medium leading-5 tracking-tight",
      className
    )}
    {...props}
  />
))
AlertTitle.displayName = "AlertTitle"

const AlertDescription = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="alert-description"
    className={cn(
      "mt-0.5 text-sm opacity-90 [&_p]:leading-relaxed [&_ul]:mt-1.5 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-4",
      className
    )}
    {...props}
  />
))
AlertDescription.displayName = "AlertDescription"

const AlertAction = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="alert-action"
    className={cn(
      "col-start-3 row-span-2 row-start-1 mt-2 flex shrink-0 flex-wrap items-center gap-2 sm:mt-0 sm:self-center",
      className
    )}
    {...props}
  />
))
AlertAction.displayName = "AlertAction"

const AlertFrame = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="alert-frame"
    className={cn(
      "overflow-hidden rounded-xl border bg-card divide-y divide-border [&>[data-slot=alert]]:rounded-none [&>[data-slot=alert]]:border-0",
      className
    )}
    {...props}
  />
))
AlertFrame.displayName = "AlertFrame"

export { Alert, AlertTitle, AlertDescription, AlertAction, AlertFrame, alertVariants }
