# Auth sequences

Cookie session, not JWT. Browser sends `credentials: "include"`. Dev: Vite proxies `/api` so `JSESSIONID` is first-party. Prod **MVP target:** SPA and API same origin from the JAR.

Request/response bodies: [api-contract.md](./api-contract.md). `GlobalExceptionHandler` body: `{ timestamp, status, code, message }`. Auth codes: `16100`–`16108`.

Org, channel, and message APIs additionally require `email_verified` (`CurrentUserService.requireVerifiedUser()`).

---

## Signup

No session. User row + verification token + queued email.

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant SPA as SPA /signup
  participant API as AuthController
  participant Auth as AuthService
  participant DB as PostgreSQL
  participant Q as event_queue
  participant Mail as EmailQueueProcessor

  User->>SPA: Submit email, password, displayName
  SPA->>API: POST /api/auth/signup
  API->>Auth: signup(...)
  Auth->>DB: existsByEmail?
  alt email taken
    Auth-->>API: CommonException 16100
    API-->>SPA: 409 EMAIL_ALREADY_EXISTS
  else new user
    Auth->>DB: INSERT users EMAIL, email_verified=false, password_hash
    Auth->>DB: INSERT user_preferences
    Auth->>DB: INSERT auth_tokens EMAIL_VERIFICATION 6 digits, 15 min
    Auth->>Q: INSERT EMAIL payload
    Auth-->>API: User
    API-->>SPA: 201 AuthResponse emailVerified=false
    Note over SPA: No JSESSIONID yet
    Mail->>Q: poll EMAIL
    alt app.email.enabled
      Mail->>User: SMTP 6-digit code
    else local default
      Mail-->>Mail: log body including code
    end
  end
```

---

## Login

Requires `auth_provider=EMAIL` and `email_verified=true`. Then session fixation protection + attributes.

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant SPA as SPA /login
  participant API as AuthController
  participant Auth as AuthService
  participant DB as PostgreSQL

  User->>SPA: Submit email, password
  SPA->>API: POST /api/auth/login
  API->>Auth: login(email, password)
  Auth->>DB: findByEmail
  alt missing or bad password
    Auth-->>API: 16101 INVALID_CREDENTIALS
    API-->>SPA: 401
  else auth_provider is OAUTH
    Auth-->>API: 16107 USE_OAUTH_LOGIN
    API-->>SPA: 400
  else email_verified is false
    Auth-->>API: 16102 EMAIL_NOT_VERIFIED
    API-->>SPA: 403
    SPA->>SPA: Show VerifyEmailForm
  else ok
    Auth-->>API: User
    API->>API: changeSessionId if session exists
    API->>API: session userId, userEmail
    API-->>SPA: 200 AuthResponse + Set-Cookie JSESSIONID
    SPA->>SPA: setUser, navigate /
  end
```

Verify-email (`POST /api/auth/verify-email`) is the other path that calls `establishSession` — same cookie outcome after a valid unused token.

---

## Verified session (subsequent request)

Example: `GET /api/auth/me` (no RLS) and a protected call `GET /api/workspaces` (RLS required).

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant SPA as AuthProvider / WorkspaceGate
  participant API as Spring Security
  participant SAF as SessionAuthenticationFilter
  participant RLSF as RlsContextFilter
  participant AuthC as AuthController
  participant Guard as RlsControllerGuardAspect
  participant WS as WorkspaceController
  participant Ctx as RlsContext ThreadLocal

  User->>SPA: Load app
  SPA->>API: GET /api/auth/me Cookie JSESSIONID
  API->>SAF: session userId?
  SAF->>SAF: Authentication principal=userId ROLE_USER
  Note over RLSF: /api/auth/** skipped
  API->>AuthC: me()
  AuthC->>AuthC: session userId, load User
  AuthC-->>SPA: 200 AuthResponse
  SPA->>SPA: isAuthenticated, render WorkspaceGate
  SPA->>API: GET /api/workspaces
  API->>SAF: restore Authentication
  API->>RLSF: resolveUserId from session
  RLSF->>Ctx: setCurrentUserId
  API->>Guard: not AuthController
  Guard->>Ctx: getCurrentUserId non-null
  API->>WS: getMyWorkspaces
  WS-->>SPA: 200 WorkspaceListResponse
  RLSF->>Ctx: clear()
```

---

## Unauthorized access

Two failure modes: no session (401 from Security or `NOT_AUTHENTICATED`), and session without RLS on a non-auth controller (403 `ACCESS_DENIED` from the aspect).

```mermaid
sequenceDiagram
  autonumber
  actor Caller
  participant API as SecurityFilterChain
  participant SAF as SessionAuthenticationFilter
  participant RLSF as RlsContextFilter
  participant Guard as RlsControllerGuardAspect
  participant Chat as ChatController
  participant GEH as GlobalExceptionHandler

  Caller->>API: GET /api/chat/channels/1/messages (no cookie)
  API->>SAF: no session
  Note over API: anyRequest authenticated
  API-->>Caller: 401 empty body (HttpStatusEntryPoint)

  Caller->>API: GET /api/auth/me (no cookie)
  API->>SAF: no session
  Note over API: /api/auth/** permitAll
  API->>API: AuthController.me session missing
  API->>GEH: CommonException 16108
  GEH-->>Caller: 401 JSON NOT_AUTHENTICATED

  Caller->>API: GET /api/chat/channels/1/messages (cookie but RLS unset)
  API->>SAF: may set Authentication
  API->>RLSF: userId null
  API->>Guard: RlsContext empty
  Guard->>GEH: CommonException 19000 ACCESS_DENIED
  GEH-->>Caller: 403 JSON
```

Channel membership failures inside `ChatService` also return **403** `ACCESS_DENIED` (`19000`) after RLS context is present — see [sequence-messaging.md](./sequence-messaging.md).
