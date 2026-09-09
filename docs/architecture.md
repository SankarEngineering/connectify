# Architecture

Connectify is an internal Slack-like app: people sign in, belong to **workspaces**, talk in **channels**, and exchange **messages**. This document is C4-style context + containers, mapped to this repo.

Gradle project name: `core`. Java package: `com.sankar.core`. Web app: `frontend/connectify/apps/web`.

REST request/response shapes: **[api-contract.md](./api-contract.md)**. SPA routes and env: **[frontend.md](./frontend.md)**.

---

## Implemented vs MVP target

### Implemented

| Area | Where |
| --- | --- |
| Email/password signup, verify (6-digit), login, logout, `/api/auth/me` | `AuthController`, `AuthService`, SPA `AuthPage` |
| Servlet session (`userId`, `userEmail`) + `JSESSIONID` | `AuthController.establishSession`, `SessionAuthenticationFilter` |
| GitHub OAuth | `SecurityConfig.oauth2Login`, `CustomOAuth2UserService`. `GET /api/auth/me` treats OAuth as signed-in; `requireVerifiedUser` treats OAuth as verified |
| Workspaces, members, email invites, invite links | `/api/workspaces`, `/api/invites`, `/api/invite-links`. Create seeds public `#general` |
| Named public/private channels, directory, join, auto-join | `ChannelController`, `ChannelService`. `channels.is_private` |
| DMs, groups, messages, search, read receipts | `ChatController`, `ChatService` |
| STOMP broker + membership ACL | `/ws`, `/ws/chat` **authenticated**. SockJS origin = `FRONTEND_URL`. `StompChannelSecurityInterceptor` on CONNECT/SUBSCRIBE/SEND. Handshake principal is numeric user id (session or OAuth) |
| PostgreSQL FORCE RLS + app role | Flyway `V20260909140000`: `FORCE ROW LEVEL SECURITY`; role `connectify_app` (`NOSUPERUSER`, `NOBYPASSRLS`). Runtime pool: `SPRING_DATASOURCE_USERNAME=connectify_app`. GUCs on checkout: `RlsAwareDataSource` / `RlsSession` |
| Attachments | `AttachmentService` requires channel access; `attachments` RLS via parent `messages.channel_id` |
| Auth throttling + validation | `AuthRateLimitFilter` / `AuthRateLimiter` (in-memory, `16109`); `spring-boot-starter-validation` |
| Optional SMTP (Mailpit in Compose) and RustFS object storage | `docker-compose.yml`, `EmailQueueProcessor` |
| SPA: auth + workspace gate + three-pane chat | `/login`, `/signup`, `/`, `/w/:workspaceId/c/:channelId`. Polls REST (~6s); STOMP is available but unused by the SPA. See [frontend.md](./frontend.md) |

Org/channel/message HTTP APIs require a **verified** session (`CurrentUserService.requireVerifiedUser()`).

### MVP target (packaging and leftover auth UI)

| Gap | Reality today |
| --- | --- |
| Single-artifact ship: env + `dist` + JAR | `bun run build` produces `apps/web/dist`. Copy into `src/main/resources/static/` (gitignored) + `bootJar` is **not** wired. CI still builds deleted `src/ui/message` |
| Forgot-password UI | API exists (`/api/auth/forgot-password`, `/reset-password`); button is a disabled placeholder |
| Social login UI | Buttons are disabled “Google / Microsoft / SSO”; they do not hit GitHub OAuth |
| Remember-me | Checkbox is local UI state; session timeout is unchanged |
| SPA fallback for `/login` when served from the JAR | Security permits `/`, `/index.html`, `/assets/**`; client routes (`/login`, `/w/...`) still need a resource handler |

### Open risk (residual)

Hardening for WS auth, FORCE RLS, and attachment membership **shipped**. These remain:

| Finding | Reality today |
| --- | --- |
| Superuser / owner login | Connecting as `postgres` still bypasses FORCE RLS. The **Hibernate pool must** use `connectify_app` (`SPRING_DATASOURCE_USERNAME`). Flyway should keep `FLYWAY_USER=postgres` for migrations |
| Tests | No cross-tenant Hibernate integration test that user A cannot `findById` user B’s message |
| Auth codes | In-memory rate limiter is per-JVM (does not share across replicas). Codes remain 6 digits |
| Role secret | `connectify_app` password is created in Flyway (`V20260909140000`) — rotate outside local/dev |
| CSRF | Still **off by design**; cookie is `HttpOnly` + `SameSite=Lax`. Do not set `SameSite=None` |
| Packaging | JAR copy of frontend `dist` / CI still pointing at deleted `src/ui/message` |

### Beyond MVP (API exists, not first UI)

Attachments (membership + RLS **Implemented**; no first-class SPA uploader), thumbnails, full-text search, notifications table, presence, message idempotency keys, file chunks in Postgres.

---

## System context

```mermaid
flowchart TB
  user["Internal user\n(browser)"]
  connectify["Connectify\nSPA + Spring API"]
  pg["PostgreSQL"]
  mail["SMTP / Mailpit\n(optional)"]
  gh["GitHub OAuth\n(optional)"]
  rustfs["RustFS S3\n(optional attachments)"]

  user -->|"HTTPS, cookie session"| connectify
  connectify --> pg
  connectify -.->|"verification / reset codes"| mail
  connectify -.->|"oauth2Login"| gh
  connectify -.->|"files"| rustfs
```

Connectify does not federate other chat systems. Identity is local (`users.auth_provider = EMAIL`) or GitHub (`OAUTH`).

---

## Containers

```mermaid
flowchart TB
  subgraph browser["Browser"]
    spa["Vite React SPA\nfrontend/connectify/apps/web\nport 3000 in dev"]
  end

  subgraph api["Spring Boot process — artifact core-*.jar"]
    webmvc["Spring MVC REST\n/api/**"]
    security["Spring Security\nsession + OAuth2"]
    rlsjava["RLS filters / aspect / interceptor"]
    services["Services\nAuth, Workspace, Chat, Email"]
    ws["STOMP broker\n/ws, /ws/chat"]
    sched["Scheduled processors\nEmailQueue, MessageQueue"]
    static["classpath:/static\n**MVP target** packaged SPA"]
  end

  pg[("PostgreSQL 16\nDB connectify\nFlyway + RLS")]
  mailpit["Mailpit\nSMTP 1025 / UI 8025"]
  rustfs["RustFS\n9000"]

  spa -->|"dev: proxy /api /ws\nprod: same origin"| webmvc
  spa --> ws
  webmvc --> security
  security --> rlsjava
  rlsjava --> services
  services --> pg
  ws --> services
  sched --> pg
  sched --> mailpit
  services -.-> rustfs
  static -.-> spa
```

### SPA (`frontend/connectify`)

- Package manager: **bun** (`packageManager: bun@1.4.0`), Turbo workspaces `apps/*`, `packages/*`.
- Dev: `bun run dev` (or `bun run --filter=web dev`) → Vite on **3000**, proxy to API via `VITE_BACKEND_URL` (default `http://localhost:10000`).
- Build: `bun run build` → `apps/web/dist`. Cross-origin API prefix: `VITE_API_URL` (empty = same-origin `/api`).
- Routes **Implemented**: `/login`, `/signup`, `/` (workspace gate), `/w/:workspaceId/c/:channelId` (three-pane shell). Clients: `auth-api.ts`, `workspace-api.ts`, `chat-api.ts`.
- Realtime: HTTP poll in the SPA; STOMP is **Implemented** on the API (`/ws/**` authenticated, channel ACL) but unused by the UI.

### API (`./gradlew`)

- Java 17, Spring Boot 4.0.0, `bootJar` → `build/libs/*.jar`.
- Default active profile `dev`. Local port in gitignored `application-dev.yml`: **10000**. `docker`/`prod` default **8080**.
- Serves `/api/**`. Contract: [api-contract.md](./api-contract.md). Permits static paths so a copied SPA can load from the same origin.

### PostgreSQL

- Compose service `postgres:16-alpine`, database `connectify`.
- Flyway `classpath:db/migration`. Hibernate `ddl-auto: validate`.
- Session variable `app.current_user_id` drives RLS (`current_app_user_id()`).

### Mail (optional)

- Compose `mailpit` for local SMTP.
- `EmailService` enqueues `event_queue` rows (`EMAIL`); `EmailQueueProcessor` sends every 2s if `app.email.enabled=true`.
- Local default `app.email.enabled=false`: the 6-digit code is **logged**, not mailed.

### Object storage (optional)

- Compose `rustfs`. Attachments have membership checks + RLS (**Implemented**); the first UI does not upload files.

---

## Backend layers

```mermaid
flowchart TB
  req[HTTP request]
  saf[SessionAuthenticationFilter]
  rlsf[RlsContextFilter]
  sec[authorizeHttpRequests]
  guard[RlsControllerGuardAspect]
  ctrl[RestController]
  svc["@Transactional service"]
  rlsint[RlsConnectionInterceptor\nSET LOCAL app.current_user_id]
  jpa[JPA / JDBC]
  db[(PostgreSQL RLS)]

  req --> saf --> rlsf --> sec --> guard --> ctrl --> svc
  svc --> rlsint --> jpa --> db
```

| Component | Role |
| --- | --- |
| `SessionAuthenticationFilter` | If `HttpSession.userId` + `userEmail` exist, set `UsernamePasswordAuthenticationToken` (principal = `Long` userId, `ROLE_USER`) |
| `RlsAwareDataSource` | Wraps the pool; on checkout sets `app.current_user_id` / `app.system` via `RlsSession` on the **same** connection Hibernate uses |
| `RlsContextFilter` | Copy user id into `RlsContext` ThreadLocal; skip `/api/auth/**`, swagger, actuator, `/ws` (STOMP interceptor sets RLS for messaging) |
| `RlsControllerGuardAspect` | All `com.sankar.core.controller.*` except `AuthController` require `RlsContext` |
| `RlsConnectionInterceptor` | Belt-and-suspenders `SET LOCAL` on `@Transactional` service methods |
| Both servlet filters | Auto-registration **disabled** so they run only inside the Security filter chain |

CSRF is **off by design**. Session cookie: `HttpOnly`, `SameSite=Lax`. Do not set `SameSite=None`. Auth POSTs are rate-limited in-process (`16109`).

---

## Auth model

1. `POST /api/auth/signup` — create `users` (`auth_provider=EMAIL`, `email_verified=false`), `auth_tokens` EMAIL_VERIFICATION, queue mail. **No session.**
2. `POST /api/auth/verify-email` — mark verified, `establishSession` (session fixation: `changeSessionId`).
3. `POST /api/auth/login` — BCrypt match; reject unverified (`16102`) and OAuth-only accounts (`16107`); then `establishSession`.
4. Later requests — cookie → session attributes → SecurityContext → RLS. `GET /api/auth/me` also accepts GitHub OAuth (`OAuth2User`) and treats that user as signed-in.
5. `POST /api/auth/logout` — invalidate session, clear SecurityContext. Spring also exposes `/logout`.

GitHub: `/oauth2/authorization/github` → `defaultSuccessUrl(frontendUrl)`. OAuth users are treated as verified for org/channel/message APIs.

---

## Tenancy and RLS

Product “organization” = `workspaces`. Membership = `workspace_members` (`OWNER` / `ADMIN` / `MEMBER` / `VIEWER`).

Named channels have `is_private`:

- **Public** (`false`, including `#general`): listed for every workspace member. Opening (`GET /api/channels/{id}`), `POST .../join`, or first send/list **auto-joins** so `channel_members` exists before message RLS.
- **Private** (`true`; DMs/groups are stored private): only existing `channel_members` may list, open, or post.

Message RLS requires channel membership and `sender_id = current_app_user_id()` on insert — that is why public auto-join exists. Attachment RLS follows the parent message’s channel.

**FORCE RLS is Implemented** on `workspace_members`, `channels`, `channel_members`, `messages`, `notifications`, `invite_links`, `attachments`. Queue processors set `app.system=true` for the system-bypass policies.

Runtime JDBC user **must** be `connectify_app`. Superuser `postgres` still bypasses FORCE RLS (**Open risk** if `SPRING_DATASOURCE_USERNAME` is wrong). Flyway uses `FLYWAY_USER` (default `postgres`) to migrate.

Tables **without** RLS: `users`, `workspaces`, `invites`, `auth_tokens`, queues, `file_*`. Isolation there is service-layer only.

---

## Deployment topology

**Local development (Implemented)**

```mermaid
flowchart LR
  subgraph host["Developer machine"]
    vite["Vite :3000"]
    boot["Gradle bootRun :10000"]
  end
  subgraph compose["docker compose — infra only"]
    pg["postgres :5432"]
    mp["mailpit :1025/:8025"]
    rf["rustfs :9000"]
  end
  vite -->|"proxy /api /ws"| boot
  boot --> pg
  boot --> mp
  boot -.-> rf
```

Compose does **not** run the API or SPA. Comment in `docker-compose.yml`: run `./gradlew bootRun` and the frontend `dev` script locally.

**Production (MVP target)**

```mermaid
flowchart TB
  env["Environment\nSPRING_PROFILES_ACTIVE=prod\n+ secrets"]
  jar["core-*.jar\nstatic SPA + API"]
  pg[(Managed PostgreSQL)]
  smtp[SMTP]
  env --> jar
  jar --> pg
  jar -.-> smtp
```

Ship: (1) env file / secret store, (2) frontend `dist` copied into `src/main/resources/static/` before `bootJar`, (3) `java -jar`. Details: [deployment.md](./deployment.md).
