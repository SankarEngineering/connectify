import { AlertCircle, Loader2 } from "lucide-react"
import type { ReactNode } from "react"

import { cn } from "@workspace/ui/lib/utils"

interface StatusProps {
  title: string
  description?: string
  action?: ReactNode
  className?: string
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
      className={cn("flex flex-1 items-center justify-center py-16 text-muted-foreground", className)}
    >
      <Loader2 className="size-5 animate-spin" aria-hidden />
      <span className="sr-only">{label}</span>
    </div>
  )
}

export function EmptyState({ title, description, action, className }: StatusProps) {
  return (
    <div className={cn("flex flex-1 flex-col items-center justify-center px-6 py-16 text-center", className)}>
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
      <AlertCircle className="mb-2 size-5 text-destructive" aria-hidden />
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
