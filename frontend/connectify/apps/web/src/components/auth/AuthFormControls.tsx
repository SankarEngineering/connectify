import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react"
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
    <div className="mt-4 first:mt-4">
      <div className="mb-1.5 flex items-baseline justify-between">
        <label htmlFor={id} className="block text-[13px] leading-[18px] font-medium">
          {label}
        </label>
        {hint}
      </div>

      <div
        className={`flex h-10 items-center rounded-md border bg-transparent px-3 focus-within:border-shell-accent ${
          error ? "border-destructive" : "border-shell-border"
        }`}
      >
        {Icon ? <Icon className="mr-2 size-4 shrink-0 text-shell-muted" /> : null}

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
            className="ml-2 shrink-0 rounded text-shell-muted hover:text-shell-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shell-accent"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        ) : null}
      </div>

      {error ? (
        <p id={errorId} className="mt-1.5 text-xs text-destructive">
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
      className="ui-btn ui-btn-primary ui-btn-lg mt-4 w-full"
    >
      {loading ? <Loader2 className="mr-2 size-4 animate-spin" aria-hidden /> : null}
      {children}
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
      className={`mt-4 flex items-start gap-2 rounded-md border px-3 py-2.5 text-sm ${
        isError
          ? "border-destructive/30 bg-destructive/10 text-destructive"
          : "border-emerald-800/25 bg-emerald-800/10 text-emerald-900 dark:border-emerald-300/30 dark:bg-emerald-300/10 dark:text-emerald-200"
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
      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-shell-border" />
        <span className="text-xs text-shell-muted">or continue with</span>
        <div className="h-px flex-1 bg-shell-border" />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {["Google", "Microsoft", "SSO"].map((provider) => (
          <button
            key={provider}
            type="button"
            disabled
            title="Coming soon"
            className="ui-btn ui-btn-secondary ui-btn-lg text-shell-muted"
          >
            {provider}
          </button>
        ))}
      </div>
    </>
  )
}
