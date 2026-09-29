import { avatarColor, initials } from "@/lib/format.ts"
import { cn } from "@workspace/ui/lib/utils"

interface AvatarProps {
  name: string
  seed: number | string
  size?: "sm" | "md" | "lg"
  online?: boolean
  className?: string
}

const SIZE = {
  sm: "size-6 text-[10px]",
  md: "size-8 text-xs",
  lg: "size-9 text-sm",
} as const

export function Avatar({ name, seed, size = "md", online, className }: AvatarProps) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <span
        aria-hidden
        className={cn(
          "flex items-center justify-center rounded-full font-semibold text-white",
          SIZE[size]
        )}
        style={{ backgroundColor: avatarColor(seed) }}
      >
        {initials(name)}
      </span>
      {online !== undefined ? (
        <span
          className={cn(
            "absolute -right-0.5 -bottom-0.5 size-2 rounded-full ring-2 ring-background",
            online ? "bg-emerald-400" : "bg-muted-foreground/60"
          )}
          aria-label={online ? "Online" : "Offline"}
        />
      ) : null}
    </span>
  )
}
