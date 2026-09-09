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
| GitHub OAuth login (API only) | `SecurityConfig.oauth2Login`, `CustomOAuth2UserService` |
| Workspaces, members, email invites, invite links | `/api/workspaces`, `/api/invites`, `/api/invite-links`. Create seeds public `#general` (`ChannelService.createDefaultGeneralChannel`) |
| Named public/private channels, directory, join, auto-join | `ChannelController`, `ChannelService`. `channels.is_private`. Public: visible to all workspace members; open/join/send/list auto-adds `channel_members` so RLS can allow message rows |
| DMs, groups, messages, search, read receipts | `ChatController`, `ChatService` (`POST /api/chat/messages`, `GET .../messages`) |
| STOMP broker, typing, presence, async message fan-out | `/ws`, `/ws/chat`, `MessageQueueProcessor` — **Open risk** (see below) |
| PostgreSQL schema (Flyway) + RLS policies | `db/migration`, `Rls*` classes — **Open risk** (not FORCE) |
| Optional SMTP (Mailpit in Compose) and RustFS object storage | `docker-compose.yml`, `EmailQueueProcessor` |
| SPA: auth + workspace gate + three-pane chat | `/login`, `/signup`, `/`, `/w/:workspaceId/c/:channelId`. `WorkspaceGate`, `AppShell` (sidebar, transcript, composer, members), create channel, DMs, logout. Polls REST (~6s); no STOMP. Build: `bun run build` → `frontend/connectify/apps/web/dist`. See [frontend.md](./frontend.md) |

Org/channel/message HTTP APIs require a **verified** session (`CurrentUserService.requireVerifiedUser()`).

### MVP target (packaging and leftover auth UI)

| Gap | Reality today |
| --- | --- |
| Single-artifact ship: env + `dist` + JAR | `bun run build` produces `apps/web/dist`. Copy into `src/main/resources/static/` (gitignored) + `bootJar` is **not** wired. CI still builds deleted `src/ui/message` |
| Forgot-password UI | API exists (`/api/auth/forgot-password`, `/reset-password`); button is a disabled placeholder |
| Social login UI | Buttons are disabled “Google / Microsoft / SSO”; they do not hit GitHub OAuth |
| Remember-me | Checkbox is local UI state; session timeout is unchanged |
| SPA fallback for `/login` when served from the JAR | Security permits `/`, `/index.html`, `/assets/**`; client routes (`/login`, `/w/...`) still need a resource handler |

### Open risk (security hardening unfinished)

These stay labeled risk until the security track lands. They are **not** “unimplemented product APIs.”

| Finding | Reality today |
| --- | --- |
| WebSocket | `/ws/**` is `permitAll`. No STOMP `SUBSCRIBE`/`SEND` membership interceptor. `MessageQueueProcessor` publishes to `/topic/channel.{id}`. Handshake specializes OAuth2, not email sessions |
| RLS bypass | Policies are `ENABLE` not `FORCE`. Compose uses table-owner `postgres`, which bypasses RLS. Java membership checks are the reliable control. Processors also run as owner |
| Attachment IDOR | `AttachmentController` only proves *a* session exists, then loads by `messageId` / `attachmentId`. `attachments` has no RLS. Any authenticated user can upload to or download any message’s files |

### Beyond MVP (API exists, not first UI)

Attachments (blocked for product use by IDOR above), thumbnails, full-text search, notifications table, presence, message idempotency keys, file chunks in Postgres.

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
- Realtime: HTTP poll, not STOMP (**Open risk** on `/ws/**`).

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

- Compose `rustfs`. Attachments are **Beyond MVP** for the first UI and **Open risk** (IDOR) until download/upload checks channel membership.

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
| `RlsContextFilter` | Copy user id into `RlsContext` ThreadLocal; skip `/api/auth/**`, swagger, actuator, `/ws` |
| `RlsControllerGuardAspect` | All `com.sankar.core.controller.*` except `AuthController` require `RlsContext` |
| `RlsConnectionInterceptor` | Around `@Transactional` **service** methods: `SET LOCAL app.current_user_id` |
| Both filters | `@Component` auto-registration is **disabled** so they run only inside the Security filter chain (otherwise `OncePerRequestFilter` skips the in-chain copy and every session request 401s) |

`CookieCsrfTokenRepository` is imported in `SecurityConfig` but CSRF is **disabled**. Session cookie + `SameSite=Lax` is the current CSRF stance.

---

## Auth model

1. `POST /api/auth/signup` — create `users` (`auth_provider=EMAIL`, `email_verified=false`), `auth_tokens` EMAIL_VERIFICATION, queue mail. **No session.**
2. `POST /api/auth/verify-email` — mark verified, `establishSession` (session fixation: `changeSessionId`).
3. `POST /api/auth/login` — BCrypt match; reject unverified (`16102`) and OAuth-only accounts (`16107`); then `establishSession`.
4. Later requests — cookie → session attributes → SecurityContext → RLS.
5. `POST /api/auth/logout` — invalidate session, clear SecurityContext. Spring also exposes `/logout`.

GitHub: `/oauth2/authorization/github` → `defaultSuccessUrl(frontendUrl)`.

---

## Tenancy and RLS

Product “organization” = `workspaces`. Membership = `workspace_members` (`OWNER` / `ADMIN` / `MEMBER` / `VIEWER`).

Named channels have `is_private`:

- **Public** (`false`, including `#general`): listed for every workspace member. Opening (`GET /api/channels/{id}`), `POST .../join`, or first send/list **auto-joins** so `channel_members` exists before message RLS.
- **Private** (`true`; DMs/groups are stored private): only existing `channel_members` may list, open, or post.

Message RLS still requires channel membership and `sender_id = current_app_user_id()` on insert — that is why public auto-join exists.

Tables **with** RLS: `workspace_members`, `channels`, `channel_members`, `messages`, `notifications`, `invite_links`.

Tables **without** RLS: `users`, `workspaces`, `invites`, `attachments`, `auth_tokens`, queues, `file_*`. Isolation there is service-layer only. **Open risk:** attachment IDOR; owner-role RLS bypass (see Implemented vs MVP target).

`RlsConnectionInterceptor` only wraps `com.sankar.core.service` methods annotated `@Transactional`. Service methods **without** that annotation do not set `SET LOCAL` (e.g. `WorkspaceService.getWorkspacesForUser`).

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
