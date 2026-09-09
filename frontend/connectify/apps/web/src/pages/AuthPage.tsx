import { Link, useNavigate } from "react-router"
import { useState } from "react"

import { BrandLockup } from "@/components/brand/BrandMark.tsx"
import { LoginForm } from "@/components/auth/LoginForm.tsx"
import { SignupForm } from "@/components/auth/SignupForm.tsx"
import { VerifyEmailForm } from "@/components/auth/VerifyEmailForm.tsx"

export type AuthMode = "login" | "signup"

interface AuthPageProps {
  mode: AuthMode
}

const COPY: Record<AuthMode, { title: string; subtitle: string }> = {
  login: {
    title: "Welcome back",
    subtitle: "Sign in to continue to your workspace",
  },
  signup: {
    title: "Create your account",
    subtitle: "Use your work email. We’ll send a 6-digit confirmation code.",
  },
}

const TAB_BASE =
  "flex flex-1 items-center justify-center px-5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-shell-accent sm:px-8"
const TAB_ACTIVE = `${TAB_BASE} border-b-2 border-shell-accent bg-shell-panel text-shell-fg`
const TAB_INACTIVE = `${TAB_BASE} border-b-2 border-transparent bg-shell-elevated text-shell-muted hover:text-shell-fg`

/**
 * Combined sign-in / sign-up screen. The active tab is driven by the route
 * (`/login` vs `/signup`) so each state is linkable and the back button works.
 * After sign-up the right-hand column swaps to the email verification step.
 */
export function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate()
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null)

  const isLogin = mode === "login"
  const copy = pendingVerificationEmail
    ? { title: "Check your email", subtitle: "One last step to activate your account" }
    : COPY[mode]

  function switchMode(next: AuthMode) {
    setPendingVerificationEmail(null)
    if (next !== mode) navigate(next === "login" ? "/login" : "/signup")
  }

  return (
    <div className="flex h-full w-full overflow-y-auto bg-shell text-shell-fg">
      <aside className="relative hidden w-1/2 min-h-full flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-950 via-shell-panel to-shell p-12 lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 -left-32 size-[28rem] rounded-full bg-shell-accent/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -bottom-24 size-[22rem] rounded-full bg-sky-500/10 blur-3xl"
        />

        <Link to="/" className="relative">
          <BrandLockup size="lg" />
        </Link>

        <div className="relative max-w-md">
          <h2 className="font-heading text-3xl leading-tight font-bold tracking-tight">
            Your organization&apos;s workspace.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-shell-muted">
            Channels for topics, direct messages for one-to-one, and a shared
            member directory — sign in with your work account to continue.
          </p>
        </div>

        <p className="relative text-xs text-shell-subtle">
          © {new Date().getFullYear()} Connectify
        </p>
      </aside>

      <main className="flex min-h-full w-full items-center justify-center px-6 py-10 lg:w-1/2">
        <div className="flex w-full max-w-md flex-col gap-4">
          <Link to="/" className="mb-1 lg:hidden">
            <BrandLockup size="md" />
          </Link>

          <div className="flex flex-col pb-1">
            <h1 className="font-heading text-left text-2xl font-bold tracking-tight">{copy.title}</h1>
            <p className="text-left text-sm text-shell-muted">{copy.subtitle}</p>
          </div>

          {pendingVerificationEmail ? (
            <VerifyEmailForm
              email={pendingVerificationEmail}
              onBack={() => setPendingVerificationEmail(null)}
            />
          ) : (
            <>
              <div role="tablist" aria-label="Sign in or sign up" className="flex overflow-hidden rounded-md">
                <button
                  type="button"
                  role="tab"
                  aria-selected={isLogin}
                  className={isLogin ? TAB_ACTIVE : TAB_INACTIVE}
                  onClick={() => switchMode("login")}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isLogin}
                  className={isLogin ? TAB_INACTIVE : TAB_ACTIVE}
                  onClick={() => switchMode("signup")}
                >
                  Sign Up
                </button>
              </div>

              {isLogin ? (
                <LoginForm onNeedsVerification={setPendingVerificationEmail} />
              ) : (
                <SignupForm onSignedUp={setPendingVerificationEmail} />
              )}

              <p className="mt-1 text-center text-xs text-shell-subtle sm:text-sm">
                {isLogin ? (
                  <>
                    New to Connectify?{" "}
                    <Link to="/signup" className="text-shell-accent-soft hover:text-shell-fg">
                      Create an account
                    </Link>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <Link to="/login" className="text-shell-accent-soft hover:text-shell-fg">
                      Sign in
                    </Link>
                  </>
                )}
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
