/**
 * Minimal fetch wrapper for the Connectify backend.
 *
 * Requests go to `/api/...` on the same origin. In development the Vite dev
 * server proxies that prefix to the Spring Boot app (see vite.config.ts), so
 * the session cookie set by the backend is first-party and needs no CORS
 * gymnastics.
 */

/** Shape produced by GlobalExceptionHandler on the backend. */
interface ApiErrorBody {
  timestamp?: string
  status?: number
  code?: string
  message?: string
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
  }
}

/** Backend ErrorCode values the UI reacts to specifically. */
export const ErrorCodes = {
  EMAIL_ALREADY_EXISTS: "16100",
  INVALID_CREDENTIALS: "16101",
  EMAIL_NOT_VERIFIED: "16102",
  INVALID_VERIFICATION_CODE: "16103",
  EMAIL_ALREADY_VERIFIED: "16104",
  WEAK_PASSWORD: "16106",
  USE_OAUTH_LOGIN: "16107",
  NOT_AUTHENTICATED: "16108",
  VALIDATION_ERROR: "20001",
} as const

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"

interface RequestOptions {
  method?: Method
  body?: unknown
  signal?: AbortSignal
}

export async function apiRequest<T>(
  path: string,
  { method = "GET", body, signal }: RequestOptions = {}
): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method,
      credentials: "include",
      headers:
        body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Could not reach the server. Check your connection and try again."
    )
  }

  if (!response.ok) {
    throw await toApiError(response)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

async function toApiError(response: Response): Promise<ApiError> {
  let body: ApiErrorBody | null = null
  try {
    body = (await response.json()) as ApiErrorBody
  } catch {
    // Non-JSON error body (e.g. Spring Security's bare 401): fall through to defaults.
  }
  const code =
    body?.code ??
    (response.status === 401 ? ErrorCodes.NOT_AUTHENTICATED : "HTTP_ERROR")
  const message = body?.message ?? defaultMessage(response.status)
  return new ApiError(response.status, code, message)
}

function defaultMessage(status: number): string {
  if (status === 401) return "You are not signed in."
  if (status === 403) return "You do not have permission to do that."
  if (status >= 500) return "The server ran into a problem. Please try again."
  return "Something went wrong. Please try again."
}

/** Extract a user-facing message from any thrown value. */
export function errorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error && error.message) return error.message
  return fallback
}
