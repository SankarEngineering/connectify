import { AlertCircle, Inbox, Loader2, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { cn } from "@workspace/ui/lib/utils"

interface StatusProps {
  title: string
  description?: string
  action?: ReactNode
  className?: string
  icon?: LucideIcon
}

export function LoadingState({
  label = "Loading",
  className,
}: {
  label?: string
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn("flex flex-1 items-center justify-center gap-2 py-16 text-sm text-muted-foreground", className)}
    >
      <Loader2 className="size-4 animate-spin" aria-hidden />
      <span>{label}…</span>
    </div>
  )
}

export function EmptyState({ title, description, action, className, icon: Icon = Inbox }: StatusProps) {
  return (
    <div className={cn("flex flex-1 flex-col items-center justify-center px-6 py-16 text-center", className)}>
      <span className="mb-3 flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function ErrorState({ title, description, action, className }: StatusProps) {
  return (
    <div
      role="alert"
      className={cn("flex flex-1 flex-col items-center justify-center px-6 py-16 text-center", className)}
    >
      <span className="mb-3 flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <AlertCircle className="size-5" aria-hidden />
      </span>
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function InlineError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="px-3 py-2 text-xs text-destructive">
      {children}
    </p>
  )
}
