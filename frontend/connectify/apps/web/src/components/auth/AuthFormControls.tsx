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
    <div className="mt-6 first:mt-8">
      <div className="mb-2 flex items-baseline justify-between">
        <label htmlFor={id} className="block text-sm font-medium">
          {label}
        </label>
        {hint}
      </div>

      <div
        className={`flex h-12 items-center rounded-lg border bg-transparent px-4 transition-colors focus-within:border-indigo-500 sm:h-14 ${
          error ? "border-red-500/70" : "border-shell-border"
        }`}
      >
        {Icon ? <Icon className="mr-3 size-5 shrink-0 text-shell-muted sm:size-6" /> : null}

        <input
          id={id}
          type={resolvedType}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-shell-subtle sm:text-base"
          {...inputProps}
        />

        {isPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="ml-2 shrink-0 rounded text-shell-muted transition-colors hover:text-shell-fg focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            {showPassword ? (
              <EyeOff className="size-5 sm:size-6" />
            ) : (
              <Eye className="size-5 sm:size-6" />
            )}
          </button>
        ) : null}
      </div>

      {error ? (
        <p id={errorId} className="mt-1.5 text-xs text-red-400">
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
      className="mt-6 flex h-12 w-full items-center rounded-lg bg-shell-accent text-sm font-medium text-white transition-colors hover:bg-shell-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-60 sm:h-14 sm:text-base"
    >
      <span className="flex flex-1 items-center justify-center gap-2">
        {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
        {children}
      </span>
      <ArrowRight className="mr-4 size-5 sm:size-6" aria-hidden />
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
      className={`mt-6 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm ${
        isError
          ? "border-red-500/40 bg-red-500/10 text-red-200"
          : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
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
      <div className="my-7 flex items-center gap-3">
        <div className="h-px flex-1 bg-shell-border" />
        <span className="text-xs text-shell-muted sm:text-sm">or continue with</span>
        <div className="h-px flex-1 bg-shell-border" />
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {["Google", "Microsoft", "SSO"].map((provider) => (
          <button
            key={provider}
            type="button"
            disabled
            title="Coming soon"
            className="flex h-12 items-center justify-center gap-2 rounded-lg border border-shell-border text-xs text-shell-muted transition-colors hover:bg-shell-hover disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            {provider}
          </button>
        ))}
      </div>
    </>
  )
}
