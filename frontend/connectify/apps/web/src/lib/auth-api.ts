import { apiRequest } from "@/lib/api.ts"

/** Mirrors AuthController.AuthResponse on the backend. */
export interface AuthUser {
  id: number
  email: string
  displayName: string
  username: string | null
  emailVerified: boolean
  profileComplete: boolean
}

export interface LoginRequest {
  email: string
  password: string
}

export interface SignupRequest {
  email: string
  password: string
  displayName: string
}

export interface VerifyEmailRequest {
  email: string
  code: string
}

export const authApi = {
  me: (signal?: AbortSignal) => apiRequest<AuthUser>("/api/auth/me", { signal }),

  login: (body: LoginRequest) =>
    apiRequest<AuthUser>("/api/auth/login", { method: "POST", body }),

  signup: (body: SignupRequest) =>
    apiRequest<AuthUser>("/api/auth/signup", { method: "POST", body }),

  verifyEmail: (body: VerifyEmailRequest) =>
    apiRequest<AuthUser>("/api/auth/verify-email", { method: "POST", body }),

  resendVerification: (email: string) =>
    apiRequest<{ message: string }>("/api/auth/resend-verification", {
      method: "POST",
      body: { email },
    }),

  logout: () => apiRequest<void>("/api/auth/logout", { method: "POST" }),
}
