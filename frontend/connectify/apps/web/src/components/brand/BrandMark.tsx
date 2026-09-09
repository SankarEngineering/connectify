import { cn } from "@workspace/ui/lib/utils"

const SIZE = {
  sm: "size-5",
  md: "size-8",
  lg: "size-9",
} as const

interface BrandMarkProps {
  size?: keyof typeof SIZE
  className?: string
  /** When omitted, the mark is decorative (paired with a visible wordmark). */
  title?: string
}

/** Product mark: indigo tile with a conversation bubble and two connected people. */
export function BrandMark({ size = "md", className, title }: BrandMarkProps) {
  const decorative = title === undefined
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      role={decorative ? "presentation" : "img"}
      aria-hidden={decorative}
      className={cn("shrink-0", SIZE[size], className)}
    >
      {title ? <title>{title}</title> : null}
      <rect width="32" height="32" rx="8" fill="#4F46E5" />
      <path
        fill="#F8FAFC"
        d="M8.25 8.5h14.1A3.4 3.4 0 0 1 25.75 11.9v7.85a3.4 3.4 0 0 1-3.4 3.4h-6.35l-4.55 3.2c-.52.37-1.25 0-1.25-.64v-2.56A3.4 3.4 0 0 1 7.5 19.75V11.9A3.4 3.4 0 0 1 10.9 8.5H8.25Z"
      />
      <circle cx="13.35" cy="15.7" r="2.05" fill="#4F46E5" />
      <circle cx="18.85" cy="15.7" r="2.05" fill="#4F46E5" />
      <path
        d="M14.55 18c.8.65 1.65.95 2.7.95 1.05 0 1.9-.3 2.7-.95"
        stroke="#4F46E5"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  )
}

const WORD = {
  sm: "text-[13px] font-semibold tracking-tight",
  md: "text-lg font-semibold tracking-tight",
  lg: "text-xl font-semibold tracking-tight",
} as const

interface BrandLockupProps {
  size?: keyof typeof SIZE
  className?: string
}

export function BrandLockup({ size = "md", className }: BrandLockupProps) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <BrandMark size={size} />
      <span className={WORD[size]}>Connectify</span>
    </span>
  )
}
