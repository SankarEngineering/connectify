# Security and quality review

**Hardening shipped:** `/ws/**` authenticated + STOMP channel ACL; FORCE RLS + `connectify_app`; attachment membership + RLS. **Still open:** `postgres` as pool user bypasses FORCE RLS; no cross-tenant Hibernate IT; per-JVM rate limits; 6-digit codes; rotate Flyway `connectify_app` password; CSRF off by design; JAR/`dist` CI gap. See [architecture.md](../architecture.md#open-risk-residual).

Review of a **past git snapshot** (auth work + backend/frontend). Other agents own overlapping docs; this file is the security/quality action list.

**Uncommitted files in scope:** `AuthController`, `SecurityConfig`, `RlsControllerGuardAspect`, `ErrorCode`, `GlobalExceptionHandler`, `UserController` (comment-only), and the new SPA auth stack under `frontend/connectify/apps/web`.

**Fixes applied by this review:** none. Critical issues below need coordinated changes on files other agents are actively editing (`SecurityConfig`, WebSocket config, RLS interceptor, services). Prefer those teams apply the recommended patches rather than colliding here.

---

## What the uncommitted auth work got right

| Item | Where | Why it matters |
| --- | --- | --- |
| Session id rotation on login / verify-email | `AuthController.establishSession` | Closes classic session fixation on the email/password path |
| Spring `sessionFixation().changeSessionId()` | `SecurityConfig` | Belt-and-suspenders with the controller |
| Disable Boot auto-registration of `SessionAuthenticationFilter` / `RlsContextFilter` | `SecurityConfig` | Without this, `OncePerRequestFilter` runs *outside* the security chain, the in-chain copy is skipped, and every session request 401s |
| RLS aspect order `HIGHEST_PRECEDENCE + 10` | `RlsControllerGuardAspect` | `HIGHEST_PRECEDENCE` raced `ExposeInvocationInterceptor` and broke every advised controller |
| Login blocked until `emailVerified` | `AuthService.login` | Email-verify bypass is **not** present on the password path |
| Signup does **not** open a session | `AuthController.signup` + `AuthProvider.signup` | Unverified accounts cannot use the SPA as signed-in |
| Verify-email **does** open a session | `AuthController.verifyEmail` | Matches the SPA flow |
| Same-origin Vite proxy for `/api` | `vite.config.ts` | Keeps `JSESSIONID` first-party in local dev |
| `GET /api/auth/me` + `POST /api/auth/logout` | `AuthController` | SPA session check and sign-out finally exist |
| Bean validation errors mapped to `20001` | `GlobalExceptionHandler` | Matches `frontend/.../lib/api.ts` |
| Auth form a11y basics | `AuthFormControls.tsx` | Labels, `aria-invalid`, `aria-describedby`, password toggle, `role="alert"` banners |

---

## Findings

Severity: **blocker** = do not ship / do not treat tenants as isolated; **major** = must fix before a real user cohort; **minor** = fix in the same milestone if cheap.

### 1. [blocker] WebSocket is unauthenticated and broadcasts every message to a public topic

**Files:** `SecurityConfig.java` (permit `/ws/**`), `WebSocketMessageBrokerConfig.java` (`setAllowedOriginPatterns("*")`, no inbound channel interceptor), `MessageQueueProcessor.broadcastMessage`, `ChatWebSocketController.handleTyping`

STOMP endpoints are `permitAll`. There is no `ChannelInterceptor` on `SUBSCRIBE` / `SEND`. `MessageQueueProcessor` publishes plaintext messages to `/topic/channel.{id}`. Typing and read receipts go to `/topic/channel.{id}.typing` and `.read`. Presence goes to `/topic/workspace.{id}.presence`.

Any origin can open `/ws` or `/ws/chat`, subscribe to `/topic/channel.1`, and read that channel. Handshake handler only special-cases `OAuth2AuthenticationToken`; email/password `Long` principals are coincidental. `RlsContextFilter.shouldNotFilter` skips `/ws`, so RLS never applies on the socket path.

**Fix:**

1. Require an authenticated HTTP session on the handshake (`/ws/**` authenticated, not permitAll).
2. Restrict SockJS origins to `frontend.url` (same list as CORS, not `*`).
3. Register a `ChannelInterceptor` that, on `SUBSCRIBE` to `/topic/channel.{id}`, checks `channel_members` (and workspace membership for presence topics). Reject others.
4. Prefer `convertAndSendToUser` (or a membership-checked topic naming scheme) over world-readable `/topic/channel.*`.
5. Set `RlsContext` on WS-triggered service calls the same way as HTTP.

### 2. [blocker] PostgreSQL RLS does not actually isolate tenants

**Files:** `V20260208260001__add_row_level_security.sql`, `RlsConnectionInterceptor.java`, `application-docker.yml` (user `postgres`)

Three independent failures; any one is enough for RLS to be a no-op:

1. **No `FORCE ROW LEVEL SECURITY`.** Table owners bypass RLS. Compose and docker profile connect as `postgres`, which owns the tables.
2. **Wrong connection.** The interceptor runs `jdbcTemplate.execute("SET LOCAL app.current_user_id = '…'")`. Hibernate uses a **different pool connection**. `SET LOCAL` never reaches the JPA session. Use `entityManager.unwrap(Session.class).doWork(connection -> …)` (or a datasource proxy) **inside the same transaction**.
3. **Fail-open.** If `SET LOCAL` throws, the interceptor logs a warning and still `proceed()`. Fail closed: abort the request.
4. **SQL string concat** of `userId` is unnecessary; bind or use `set_config(?, ?, true)` even though `Long` is not injectable today.
5. **Tables with no RLS:** `workspaces`, `users`, `invites`, `attachments`, `auth_tokens`, file/chunk tables. Attachment IDOR (finding 3) is unmitigated at the DB.

`RlsControllerGuardAspect` only proves a ThreadLocal is set. It does not prove the DB session variable is set.

**Fix:** dedicated non-owner DB role + `FORCE ROW LEVEL SECURITY` on every tenant table; set `app.current_user_id` on the **Hibernate** connection; fail closed; add a test that user A cannot `findById` user B’s message.

### 3. [blocker] Attachment download/upload is IDOR

**Files:** `AttachmentController.java`, `AttachmentService.java`

`uploadAttachment` / `downloadAttachment` / `getThumbnail` call `getCurrentUser` only to prove *someone* is logged in, then load by `messageId` / `attachmentId` with no channel-membership check. `attachments` has no RLS. Any session can read or attach to any message.

Allowed MIME includes `image/svg+xml` (stored XSS if the file is served inline).

**Fix:** resolve current user, load message, require `channel_members` for that user, then upload/download. Strip SVG or serve all downloads with `Content-Disposition: attachment` and a locked content type. Add tests for cross-user download 403.

### 4. [major] `/api/auth/**` is fully public; 6-digit codes are brute-forceable; no rate limits

**Files:** `SecurityConfig.java`, `AuthService.java`, `AuthTokenJpaRepository.java`, `AuthController.java`

- `/api/auth/**` is `permitAll`, including `/me` and `/logout` (those two implement their own checks — OK) **and** verify / resend / reset.
- Codes are 6 digits (`100000–999999`), 15 minutes, looked up **globally** by token string (`findValidToken`). ~1e6 guesses, no lockout, no per-IP / per-email throttle.
- Unique `(user_id, token_type)` helps a bit but does not stop an attacker who knows the victim email.
- `resendVerificationCode` throws `USER_NOT_EXIST` (account enumeration). `forgotPassword` correctly stays silent. Align them.
- Signup returns `EMAIL_ALREADY_EXISTS` (enumeration). Acceptable for UX if paired with rate limits; otherwise return a generic “if this email is new, we sent a code” and do not create a second user.

**Fix:** Bucket4j / Spring rate limit on verify, resend, login, forgot, reset (e.g. 5/min/IP and 10/hr/email). Prefer 8+ character unguessable tokens in the email link, keep a 6-digit UX only behind a tight limiter. Hash tokens at rest (`BCrypt`/`SHA-256`). On verify/reset failure, constant-time compare after lookup by **(email, type)** not global code. Make resend non-enumerating.

### 5. [major] CSRF is disabled while auth is a cookie session

**Files:** `SecurityConfig.java` (`csrf.disable()`, unused `CookieCsrfTokenRepository` import)

SPA uses `credentials: "include"` and `JSESSIONID` (`HttpOnly`, `SameSite=Lax` on docker/prod). `SameSite=Lax` blocks most cross-site POSTs in modern browsers but is not a CSRF strategy (old browsers, same-site subdomain attacks, `SameSite` none if you ever go cross-origin). CORS allows credentials from **hardcoded** origins:

```text
http://localhost:3000, :5173, :8080, https://bicolor-velva-singly.ngrok-free.dev
```

plus `frontend.url`. A stale ngrok host in production CORS is an accidental trusted origin. `Set-Cookie` is in `exposedHeaders` (useless and noisy).

`mail.debug=true` is hardcoded on the `JavaMailSender` bean (credential leakage in logs). Default RustFS keys live in `application.yml` and `.env.example`.

**Fix:** Enable CSRF with cookie-xor token (`CookieCsrfTokenRepository.withHttpOnlyFalse()` + SPA header) **or** explicitly document Lax-only same-origin and never enable credentialed CORS to extra hosts. CORS allowlist = `frontend.url` only (dev profile may add localhost). Remove ngrok. Turn `mail.debug` off except `dev`. Rotate RustFS keys; do not ship real-looking defaults in `application.yml`.

### 6. [major] New `GET /api/auth/me` ignores OAuth2 sessions (auth split-brain)

**Files:** `AuthController.me`, `AuthProvider.tsx` / `auth-api.ts`, `CustomOAuth2UserService.java`, `UserController.getCurrentUserFromContext`

`/me` reads only `session.userId`. GitHub OAuth never sets those attributes. `CustomOAuth2UserService` does not persist a `User`. Users are created lazily in `UserController` via `createUserIfNotExist`. The SPA session check never calls `/api/user/me`.

Result after GitHub redirect to `frontend.url`: SPA shows logged-out; other `/api/*` calls may still carry an OAuth security context. GitHub scope is `read:user` (often **no email**); `user-info-uri` is `/user`, not `/user/emails`.

Social buttons in `SocialProviders` are disabled, so this is latent until OAuth is wired — still a footgun because `defaultSuccessUrl(frontendUrl)` is live.

**Fix:** Resolve `/me` from `SecurityContext` (session `userId` **or** `OAuth2User`), create-if-absent in one place (OAuth success handler, not a random controller). Set `session.userId` / `userEmail` on OAuth success so `SessionAuthenticationFilter` and WS handshake share one model. Scope `user:email`. Unify `getCurrentUser` (copied in five controllers) into one component; `@AuthenticationPrincipal OAuth2User` is wrong for email sessions (`principal` is `Long`).

### 7. [major] Unauthenticated is reported as “user does not exist”

**Files:** `WorkspaceController`, `ChatController`, `InviteController`, `InviteLinkController`, `AttachmentController`, `UserController`, `ErrorCode.java`

`getCurrentUser` throws `USER_NOT_EXIST` (`10001`, HTTP 401, message “User does not exist”) when there is no session. The new code `NOT_AUTHENTICATED` (`16108`) is only used by `/api/auth/me`. Anonymous `Authentication.isAuthenticated()` is `true` in Spring — `UserController` must exclude anonymous.

`GlobalExceptionHandler` catch-all returns code `"INTERNAL_SERVER_ERROR"` instead of `ErrorCode.INTERNAL_ERROR` (`20002`). Clients that switch on numeric codes miss it.

Leftover unused codes: `ORGANIZATION_*`, `WRONG_EMAIL_PASSWORD`, `USER_ALREADY_EXISTS` vs `EMAIL_ALREADY_EXISTS`.

**Fix:** Throw `NOT_AUTHENTICATED` when there is no real principal. Use `USER_NOT_FOUND` / `USER_NOT_EXIST` only when the id was supposed to exist. Align catch-all with `20002`. Delete or stop issuing organization-era codes.

### 8. [major] Bean validation may not run; chat DTOs are unconstrained

**Files:** `build.gradle`, `AuthController` (`@Valid`), `ChatDTOs.SendMessageRequest`, `WorkspaceController.createWorkspace`

`jakarta.validation` annotations are used; `spring-boot-starter-validation` is **not** a declared dependency. If no `Validator` is on the classpath, `@Valid` is a no-op. The new `MethodArgumentNotValidException` handler would never fire. `AuthService.validatePassword` still enforces length ≥ 8; empty/invalid emails are not similarly guaranteed.

`SendMessageRequest` has no `@NotNull` / `@NotBlank`; `content` can be null. `CreateWorkspaceRequest` is a raw body with no `@Valid` in the controller. `getMessages` `size` is uncapped (DoS). `buildTsQuery` concatenates user words into `tsquery` (special characters).

**Fix:** Depend on `spring-boot-starter-validation`. Annotate mutating DTOs; `@Valid` on all `@RequestBody`. Cap `size` (e.g. 1–100) in the controller. Use parameterized full-text queries only.

### 9. [major] Invite / member privilege gaps

**Files:** `InviteService.createInvite` / `cancelInvite` / `resendInvite`, `InviteLinkService.createInviteLink`

- Email invites: any **member** can create/cancel/resend (cancel even falls back to “any membership”). Slack-like: `ADMIN`/`OWNER` only.
- Invite links: admin/owner check exists (good), but `role` is taken from the client. An admin can mint a link with `role=OWNER`.
- `GET /api/invite-links/{token}` sits behind `anyRequest().authenticated()` — cannot preview while logged out (product + security UX; permit that GET only).

**Fix:** Reuse the invite-link permission helper for email invites. Ignore client `role` except `MEMBER` (or allow `ADMIN` only for `OWNER` creators). PermitAll the token preview GET; still require auth to `join`.

### 10. [major] Zero automated tests; CI builds a deleted frontend

**Files:** no `src/test/**`; `.github/workflows/build.yml`; `build.gradle` (`-x test` in CI)

There are **no** Java tests and **no** frontend test script (`apps/web/package.json`: lint/typecheck only). CI:

- Installs `src/ui/message` (directory does not exist; app lives in `frontend/connectify`)
- Copies `src/ui/message/dist` → `src/ui/dist` (backend does not serve that path; `static/` is gitignored with no Gradle copy from the Vite app)
- Runs `./gradlew clean build -x test`
- Requires GitHub Environment `production` on every PR

Failure modes that shipped without a net: filter double-registration 401s, RLS aspect `No MethodInvocation`, OAuth vs `/me`, attachment IDOR, WS topic leak.

**Fix:** Testcontainers + `@SpringBootTest` for login/verify/session, IDOR 403s, CSRF if enabled, WS subscribe denied. Vitest for `api.ts` error mapping and AuthGuard redirects. Point CI at `frontend/connectify`. Stop `-x test`. Copy `apps/web/dist` into `src/main/resources/static` in the bootJar task. Drop `environment: production` from PR builds.

### 11. [minor] Session hygiene and password policy

**Files:** `AuthController.resetPassword`, `AuthService.validatePassword`, `LoginForm.tsx` (`rememberMe`)

- Password reset does not `session.invalidate()` other sessions or rotate the current one.
- Logout at `POST /api/auth/logout` does not `deleteCookies("JSESSIONID")` (Spring’s `/logout` does). Call `new Cookie("JSESSIONID", null)` / max-age 0 on the API logout too.
- Password policy is length ≥ 8 only.
- `rememberMe` is UI-only; servlet session timeout is the JVM default (~30 min). Either wire a longer cookie timeout or remove the checkbox.
- `establishSession` does not put `Authentication` into the current request’s `SecurityContext` (usually OK because the handler returns immediately).

### 12. [minor] Auth UI a11y and routing leftovers

**Files:** `AuthPage.tsx`, `App.tsx`, `LoginForm.tsx`, `AuthFormControls.tsx`

- Tabs: `role="tablist"` / `aria-selected` but no `id` / `aria-controls` / `role="tabpanel"` / arrow-key behavior. Either finish the tab pattern or use two links (you already have `/login` and `/signup`).
- Submit buttons: add `aria-busy={loading}`.
- Field errors are not live regions (banner is); acceptable if focus moves to the first invalid field on submit (it does not today).
- `App.tsx` `path="*"` → `Navigate to="/"` drops the original URL. When workspace routes exist, deep links will always become `/` then `/login` with `from=/`. Route `*` through `AuthGuard` or pass `location` through.
- Brand `Link to="/"` on the guest page hits `AuthGuard` → `/login` (harmless loop). Point it at `/login`.
- Social provider buttons are `disabled` with only `title`; add visually hidden “Coming soon”.

### 13. [minor] Layering and naming

- `getCurrentUser` duplicated in five controllers; mixed OAuth vs session.
- `SecurityConfig` constructs `JavaMailSender` and `StorageAdapter` (wrong layer; move to `@Configuration` classes).
- `DemoController` (`/api/demo/hello`) is leftover authenticated noise.
- OpenAPI security scheme describes OAuth2 authorize/token URLs that are not this app’s GitHub login.
- `jjwt` version in `build.gradle` is unused (good that the SPA is session-based; delete the version).
- Package `com.sankar.core` vs product name Connectify — cosmetic.

---

## Uncommitted-work checklist (auth PR)

Do **not** merge the auth slice as “done” until:

- [ ] `/me` works for both email session and OAuth (or OAuth is disabled in this environment)
- [ ] `starter-validation` is on the classpath and a bad signup body returns `20001`
- [ ] Logout clears `JSESSIONID`
- [ ] Resend-verification does not reveal whether the email exists
- [ ] Filter registration disable + RLS aspect order stay in the PR (they are load-bearing)

---

## Suggested fix order

1. WS authenticate + subscribe ACL (finding 1)  
2. RLS actually on the Hibernate connection + FORCE + non-owner role (finding 2)  
3. Attachment membership checks (finding 3)  
4. Rate limits + non-enumerating resend (finding 4)  
5. CORS allowlist / CSRF decision (finding 5)  
6. Unify current-user + `/me` (finding 6–7)  
7. Tests + CI path (finding 10)  
