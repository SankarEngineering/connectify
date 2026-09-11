import { LockKeyhole, Mail } from "lucide-react"
import { useState, type FormEvent } from "react"
import { useLocation, useNavigate } from "react-router"

import {
  AuthInput,
  FormBanner,
  SocialProviders,
  SubmitButton,
} from "@/components/auth/AuthFormControls.tsx"
import { useAuth } from "@/context/AuthProvider.tsx"
import { ApiError, ErrorCodes, errorMessage } from "@/lib/api.ts"

interface LoginFormProps {
  /** Called when the backend reports the account still needs email verification. */
  onNeedsVerification?: (email: string) => void
}

interface FieldErrors {
  email?: string
  password?: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginForm({ onNeedsVerification }: LoginFormProps) {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [rememberMe, setRememberMe] = useState(true)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function validate(): boolean {
    const errors: FieldErrors = {}
    if (!email.trim()) errors.email = "Email is required."
    else if (!EMAIL_PATTERN.test(email.trim())) errors.email = "Enter a valid email address."
    if (!password) errors.password = "Password is required."
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    if (!validate()) return

    setSubmitting(true)
    try {
      await login({ email: email.trim(), password })
      const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname
      navigate(from && from !== "/login" ? from : "/", { replace: true })
    } catch (error) {
      if (error instanceof ApiError && error.code === ErrorCodes.EMAIL_NOT_VERIFIED && onNeedsVerification) {
        onNeedsVerification(email.trim())
        return
      }
      setFormError(errorMessage(error, "Could not sign you in. Please try again."))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full text-shell-fg">
      <AuthInput
        label="Email"
        icon={Mail}
        type="email"
        name="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={fieldErrors.email}
        required
      />

      <AuthInput
        label="Password"
        icon={LockKeyhole}
        type="password"
        name="password"
        autoComplete="current-password"
        placeholder="Your password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={fieldErrors.password}
        required
      />

      <div className="mt-5 flex items-center justify-between">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="size-4 accent-shell-accent sm:size-5"
          />
          <span className="text-xs text-shell-muted sm:text-sm">Remember me</span>
        </label>

        <button
          type="button"
          disabled
          title="Coming soon"
          className="text-xs text-shell-accent-soft hover:text-shell-fg disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
        >
          Forgot password?
        </button>
      </div>

      {formError ? <FormBanner>{formError}</FormBanner> : null}

      <SubmitButton loading={submitting}>
        {submitting ? "Signing in…" : "Sign in"}
      </SubmitButton>

      <SocialProviders />
    </form>
  )
}
