import { MessageSquare } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate } from "react-router"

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
  "flex flex-1 items-center justify-center px-6 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-indigo-500 sm:px-10"
const TAB_ACTIVE = `${TAB_BASE} border-b border-[#00A3FF] bg-shell-panel text-shell-fg`
const TAB_INACTIVE = `${TAB_BASE} bg-shell-elevated text-shell-muted hover:text-shell-fg`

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
      {/* Brand panel */}
      <aside className="relative hidden w-1/2 min-h-full flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-950 via-shell-panel to-shell p-12 lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 -left-32 size-[28rem] rounded-full bg-indigo-600/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -bottom-24 size-[22rem] rounded-full bg-sky-500/10 blur-3xl"
        />

        <Link to="/" className="relative flex items-center gap-3 text-lg font-semibold">
          <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-600">
            <MessageSquare className="size-5" aria-hidden />
          </span>
          Connectify
        </Link>

        <div className="relative max-w-md">
          <h2 className="text-3xl leading-tight font-bold">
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

      {/* Form column */}
      <main className="flex min-h-full w-full items-center justify-center px-6 py-10 lg:w-1/2">
        <div className="flex w-full max-w-md flex-col gap-4">
          <Link to="/" className="mb-2 flex items-center gap-2 text-base font-semibold lg:hidden">
            <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-600">
              <MessageSquare className="size-4" aria-hidden />
            </span>
            Connectify
          </Link>

          <div className="flex flex-col pb-2">
            <h1 className="text-left text-2xl font-bold">{copy.title}</h1>
            <p className="text-left text-sm font-light text-shell-muted">{copy.subtitle}</p>
          </div>

          {pendingVerificationEmail ? (
            <VerifyEmailForm
              email={pendingVerificationEmail}
              onBack={() => setPendingVerificationEmail(null)}
            />
          ) : (
            <>
              <div role="tablist" aria-label="Sign in or sign up" className="flex overflow-hidden rounded-sm">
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

              <p className="mt-2 text-center text-xs text-shell-subtle sm:text-sm">
                {isLogin ? (
                  <>
                    New to Connectify?{" "}
                    <Link to="/signup" className="text-indigo-400 hover:text-indigo-300">
                      Create an account
                    </Link>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <Link to="/login" className="text-indigo-400 hover:text-indigo-300">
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
