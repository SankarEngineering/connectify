/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

import { ApiError, onUnauthorized } from "@/lib/api.ts"
import {
  authApi,
  type AuthUser,
  type LoginRequest,
  type SignupRequest,
  type VerifyEmailRequest,
} from "@/lib/auth-api.ts"

interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  /** True until the initial session check has finished. */
  loading: boolean
  login: (request: LoginRequest) => Promise<AuthUser>
  /**
   * Creates the account. The backend does NOT start a session here because the
   * email is unverified, so the returned user is not stored in context; callers
   * should move on to verifyEmail.
   */
  signup: (request: SignupRequest) => Promise<AuthUser>
  /** Verifies the email code and signs the user in. */
  verifyEmail: (request: VerifyEmailRequest) => Promise<AuthUser>
  resendVerification: (email: string) => Promise<void>
  logout: () => Promise<void>
  checkSession: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

/**
 * Fetches the current user. Resolves to null when there is no session and to
 * "aborted" when the request was cancelled (component unmounted), so callers
 * never touch state after unmount.
 */
async function loadSession(signal?: AbortSignal): Promise<AuthUser | null | "aborted"> {
  try {
    return await authApi.me(signal)
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "aborted"
    if (!(error instanceof ApiError && error.status === 401)) {
      console.error("Session check failed:", error)
    }
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  const checkSession = useCallback(
    (signal?: AbortSignal) =>
      loadSession(signal).then((result) => {
        if (result === "aborted") return
        setUser(result)
        setLoading(false)
      }),
    []
  )

  useEffect(() => {
    const controller = new AbortController()
    void checkSession(controller.signal)
    return () => controller.abort()
  }, [checkSession])

  useEffect(() => {
    return onUnauthorized(() => setUser(null))
  }, [])

  const login = useCallback(async (request: LoginRequest) => {
    const me = await authApi.login(request)
    setUser(me)
    return me
  }, [])

  const signup = useCallback(
    (request: SignupRequest) => authApi.signup(request),
    []
  )

  const verifyEmail = useCallback(async (request: VerifyEmailRequest) => {
    const me = await authApi.verifyEmail(request)
    setUser(me)
    return me
  }, [])

  const resendVerification = useCallback(async (email: string) => {
    await authApi.resendVerification(email)
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      setUser(null)
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      loading,
      login,
      signup,
      verifyEmail,
      resendVerification,
      logout,
      checkSession: () => checkSession(),
    }),
    [
      user,
      loading,
      login,
      signup,
      verifyEmail,
      resendVerification,
      logout,
      checkSession,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider")
  }
  return context
}
