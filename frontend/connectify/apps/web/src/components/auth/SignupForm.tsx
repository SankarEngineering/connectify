import { LockKeyhole, Mail, UserRound } from "lucide-react"
import { useState, type FormEvent } from "react"

import {
  AuthInput,
  FormBanner,
  SocialProviders,
  SubmitButton,
} from "@/components/auth/AuthFormControls.tsx"
import { useAuth } from "@/context/AuthProvider.tsx"
import { ApiError, ErrorCodes, errorMessage } from "@/lib/api.ts"

interface SignupFormProps {
  /** Called after the account is created; the caller should show the verify-code step. */
  onSignedUp: (email: string) => void
}

interface FieldErrors {
  displayName?: string
  email?: string
  password?: string
  confirmPassword?: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 8 // matches @Size(min = 8) on SignupRequest

export function SignupForm({ onSignedUp }: SignupFormProps) {
  const { signup } = useAuth()

  const [displayName, setDisplayName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function validate(): boolean {
    const errors: FieldErrors = {}
    const name = displayName.trim()
    if (!name) errors.displayName = "Display name is required."
    else if (name.length > 100) errors.displayName = "Display name must be 100 characters or fewer."

    if (!email.trim()) errors.email = "Email is required."
    else if (!EMAIL_PATTERN.test(email.trim())) errors.email = "Enter a valid email address."

    if (!password) errors.password = "Password is required."
    else if (password.length < MIN_PASSWORD_LENGTH)
      errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`

    if (confirmPassword !== password) errors.confirmPassword = "Passwords do not match."

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    if (!validate()) return

    setSubmitting(true)
    try {
      await signup({ email: email.trim(), password, displayName: displayName.trim() })
      onSignedUp(email.trim())
    } catch (error) {
      if (error instanceof ApiError && error.code === ErrorCodes.EMAIL_ALREADY_EXISTS) {
        setFieldErrors({ email: "An account with this email already exists. Try signing in." })
      } else if (error instanceof ApiError && error.code === ErrorCodes.WEAK_PASSWORD) {
        setFieldErrors({ password: error.message })
      } else {
        setFormError(errorMessage(error, "Could not create your account. Please try again."))
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full text-shell-fg">
      <AuthInput
        label="Display name"
        icon={UserRound}
        name="displayName"
        autoComplete="name"
        placeholder="How others will see you"
        maxLength={100}
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        error={fieldErrors.displayName}
        required
      />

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
        autoComplete="new-password"
        placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={fieldErrors.password}
        required
      />

      <AuthInput
        label="Confirm password"
        icon={LockKeyhole}
        type="password"
        name="confirmPassword"
        autoComplete="new-password"
        placeholder="Re-enter your password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        error={fieldErrors.confirmPassword}
        required
      />

      {formError ? <FormBanner>{formError}</FormBanner> : null}

      <SubmitButton loading={submitting}>
        {submitting ? "Creating account…" : "Create account"}
      </SubmitButton>

      <p className="mt-4 text-center text-xs text-shell-subtle">
        We&apos;ll email you a 6-digit code to confirm your address.
      </p>

      <SocialProviders />
    </form>
  )
}
