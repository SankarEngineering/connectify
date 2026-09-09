import { KeyRound } from "lucide-react"
import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router"

import { AuthInput, FormBanner, SubmitButton } from "@/components/auth/AuthFormControls.tsx"
import { useAuth } from "@/context/AuthProvider.tsx"
import { ApiError, ErrorCodes, errorMessage } from "@/lib/api.ts"

interface VerifyEmailFormProps {
  email: string
  onBack: () => void
}

const CODE_LENGTH = 6 // matches @Size(min = 6, max = 6) on VerifyEmailRequest

/**
 * Second step of sign-up (also reached from sign-in when the account is
 * unverified). Submitting a valid code signs the user in.
 */
export function VerifyEmailForm({ email, onBack }: VerifyEmailFormProps) {
  const { verifyEmail, resendVerification } = useAuth()
  const navigate = useNavigate()

  const [code, setCode] = useState("")
  const [fieldError, setFieldError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setNotice(null)

    if (code.length !== CODE_LENGTH) {
      setFieldError(`Enter the ${CODE_LENGTH}-digit code from your email.`)
      return
    }
    setFieldError(undefined)

    setSubmitting(true)
    try {
      await verifyEmail({ email, code })
      navigate("/", { replace: true })
    } catch (error) {
      if (error instanceof ApiError && error.code === ErrorCodes.EMAIL_ALREADY_VERIFIED) {
        setNotice("This email is already verified. You can sign in.")
      } else if (error instanceof ApiError && error.code === ErrorCodes.INVALID_VERIFICATION_CODE) {
        setFieldError(error.message)
      } else {
        setFormError(errorMessage(error, "Could not verify your email. Please try again."))
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResend() {
    setFormError(null)
    setNotice(null)
    setResending(true)
    try {
      await resendVerification(email)
      setNotice(`A new code was sent to ${email}.`)
    } catch (error) {
      setFormError(errorMessage(error, "Could not resend the code. Please try again."))
    } finally {
      setResending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full text-shell-fg">
      <p className="mt-8 text-sm text-shell-muted">
        We sent a {CODE_LENGTH}-digit code to{" "}
        <span className="font-medium text-white">{email}</span>. Enter it below to
        finish setting up your account.
      </p>

      <AuthInput
        label="Verification code"
        icon={KeyRound}
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={CODE_LENGTH}
        placeholder="123456"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))}
        error={fieldError}
        autoFocus
        required
      />

      {formError ? <FormBanner>{formError}</FormBanner> : null}
      {notice ? <FormBanner tone="success">{notice}</FormBanner> : null}

      <SubmitButton loading={submitting}>
        {submitting ? "Verifying…" : "Verify and continue"}
      </SubmitButton>

      <div className="mt-5 flex items-center justify-between text-xs sm:text-sm">
        <button
          type="button"
          onClick={onBack}
          className="text-shell-muted hover:text-shell-fg"
        >
          Use a different email
        </button>
        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="text-shell-accent-soft hover:text-shell-fg disabled:opacity-60"
        >
          {resending ? "Sending…" : "Resend code"}
        </button>
      </div>
    </form>
  )
}
