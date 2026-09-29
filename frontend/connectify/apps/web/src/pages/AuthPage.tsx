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
  "flex h-8 flex-1 items-center justify-center rounded-md text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shell-accent"
const TAB_ACTIVE = `${TAB_BASE} bg-shell-panel font-medium text-shell-fg`
const TAB_INACTIVE = `${TAB_BASE} text-shell-muted hover:text-shell-fg`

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
      <aside className="hidden min-h-full w-1/2 flex-col justify-between border-r border-shell-border bg-shell-sidebar p-12 lg:flex">
        <Link to="/" className="flex items-center gap-3 text-lg font-semibold">
          <span className="flex size-9 items-center justify-center rounded-md bg-shell-accent text-shell-on-accent">
            <MessageSquare className="size-5" aria-hidden />
          </span>
          Connectify
        </Link>

        <div className="max-w-md">
          <h2 className="text-[1.75rem] leading-9 font-semibold">
            Your organization&apos;s workspace.
          </h2>
          <p className="mt-4 text-sm leading-6 text-shell-muted">
            Channels for topics, direct messages for one-to-one, and a shared
            member directory. Sign in with your work account to continue.
          </p>
        </div>

        <p className="text-xs text-shell-subtle">
          © {new Date().getFullYear()} Connectify
        </p>
      </aside>

      <main className="flex min-h-full w-full items-center justify-center px-6 py-10 lg:w-1/2">
        <div className="flex w-full max-w-md flex-col gap-4">
          <Link to="/" className="mb-2 flex items-center gap-2 text-base font-semibold lg:hidden">
            <span className="flex size-8 items-center justify-center rounded-md bg-shell-accent text-shell-on-accent">
              <MessageSquare className="size-4" aria-hidden />
            </span>
            Connectify
          </Link>

          <div className="flex flex-col gap-1 pb-2">
            <h1 className="text-left text-[1.75rem] leading-9 font-semibold">{copy.title}</h1>
            <p className="text-left text-sm leading-6 text-shell-muted">{copy.subtitle}</p>
          </div>

          {pendingVerificationEmail ? (
            <VerifyEmailForm
              email={pendingVerificationEmail}
              onBack={() => setPendingVerificationEmail(null)}
            />
          ) : (
            <>
              <div
                role="tablist"
                aria-label="Sign in or sign up"
                className="flex gap-1 rounded-lg bg-shell-hover p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isLogin}
                  className={isLogin ? TAB_ACTIVE : TAB_INACTIVE}
                  onClick={() => switchMode("login")}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isLogin}
                  className={isLogin ? TAB_INACTIVE : TAB_ACTIVE}
                  onClick={() => switchMode("signup")}
                >
                  Sign up
                </button>
              </div>

              {isLogin ? (
                <LoginForm onNeedsVerification={setPendingVerificationEmail} />
              ) : (
                <SignupForm onSignedUp={setPendingVerificationEmail} />
              )}

              <p className="mt-2 text-center text-sm text-shell-muted">
                {isLogin ? (
                  <>
                    New to Connectify?{" "}
                    <Link to="/signup" className="font-medium text-shell-accent hover:underline">
                      Create an account
                    </Link>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <Link to="/login" className="font-medium text-shell-accent hover:underline">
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
