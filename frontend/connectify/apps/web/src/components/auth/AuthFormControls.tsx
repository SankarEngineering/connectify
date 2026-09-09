import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react"
import {
  useId,
  useState,
  type ComponentType,
  type InputHTMLAttributes,
  type ReactNode,
} from "react"

/**
 * Small building blocks shared by the sign-in and sign-up forms so both stay
 * visually identical and accessible (labels bound to inputs, errors announced).
 */

interface IconProps {
  className?: string
}

interface AuthInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "id"> {
  label: string
  icon?: ComponentType<IconProps>
  error?: string
  hint?: ReactNode
}

export function AuthInput({
  label,
  icon: Icon,
  error,
  hint,
  type = "text",
  ...inputProps
}: AuthInputProps) {
  const id = useId()
  const errorId = `${id}-error`
  const isPassword = type === "password"
  const [showPassword, setShowPassword] = useState(false)
  const resolvedType = isPassword && showPassword ? "text" : type

  return (
    <div className="mt-4 first:mt-5">
      <div className="mb-1.5 flex items-baseline justify-between">
        <label htmlFor={id} className="block text-sm font-medium">
          {label}
        </label>
        {hint}
      </div>

      <div
        className={`flex h-10 items-center rounded-md border bg-shell-panel/60 px-3 transition-colors focus-within:border-shell-accent focus-within:ring-3 focus-within:ring-shell-accent/30 sm:h-11 ${
          error ? "border-shell-danger/70" : "border-shell-border"
        }`}
      >
        {Icon ? <Icon className="mr-2.5 size-4 shrink-0 text-shell-muted sm:size-5" /> : null}

        <input
          id={id}
          type={resolvedType}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-shell-subtle"
          {...inputProps}
        />

        {isPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="ml-2 shrink-0 rounded text-shell-muted transition-colors hover:text-shell-fg focus-visible:outline-2 focus-visible:outline-shell-accent"
          >
            {showPassword ? (
              <EyeOff className="size-4 sm:size-5" />
            ) : (
              <Eye className="size-4 sm:size-5" />
            )}
          </button>
        ) : null}
      </div>

      {error ? (
        <p id={errorId} className="mt-1.5 text-xs text-shell-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}

interface SubmitButtonProps {
  children: ReactNode
  loading?: boolean
  disabled?: boolean
}

export function SubmitButton({ children, loading = false, disabled }: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={disabled || loading}
      className="mt-5 flex h-10 w-full items-center rounded-md bg-shell-accent text-sm font-medium text-white transition-colors hover:bg-shell-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shell-accent-soft disabled:cursor-not-allowed disabled:opacity-60 sm:h-11"
    >
      <span className="flex flex-1 items-center justify-center gap-2">
        {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
        {children}
      </span>
      <ArrowRight className="mr-3 size-4 sm:size-5" aria-hidden />
    </button>
  )
}

interface BannerProps {
  children: ReactNode
  tone?: "error" | "success"
}

/** Inline status message shown above the submit button. `role="alert"` makes it announced. */
export function FormBanner({ children, tone = "error" }: BannerProps) {
  const isError = tone === "error"
  const Icon = isError ? AlertCircle : CheckCircle2
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`mt-5 flex items-start gap-2 rounded-md border px-3 py-2 text-sm ${
        isError
          ? "border-shell-danger/40 bg-red-500/10 text-red-200"
          : "border-shell-success/40 bg-emerald-500/10 text-emerald-200"
      }`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </div>
  )
}

/** "or continue with" divider plus the social provider row. Providers are not wired yet. */
export function SocialProviders() {
  return (
    <>
      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-shell-border" />
        <span className="text-xs text-shell-muted sm:text-sm">or continue with</span>
        <div className="h-px flex-1 bg-shell-border" />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {["Google", "Microsoft", "SSO"].map((provider) => (
          <button
            key={provider}
            type="button"
            disabled
            title="Coming soon"
            className="flex h-10 items-center justify-center gap-2 rounded-md border border-shell-border text-xs text-shell-muted transition-colors hover:bg-shell-hover disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            {provider}
          </button>
        ))}
      </div>
    </>
  )
}
