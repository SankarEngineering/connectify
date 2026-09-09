# Connectify design docs

Internal collaboration product (Slack-like). These documents describe the **current codebase** and remaining gaps. Labels:

| Label | Meaning |
| --- | --- |
| **Implemented** | Present in this repo today |
| **MVP target** | Still required to ship / operate; not done yet |
| **Beyond MVP** | Backend capability that exists but is out of the first UI slice |
| **Open risk** | Security finding still unfixed; do not treat as done because the API or UI exists |

The tenant entity is a **workspace** (`workspaces` table). Product language “organization” maps to workspace. Do not introduce a separate Organization table.

HTTP shapes: **[api-contract.md](./api-contract.md)**. SPA: **[frontend.md](./frontend.md)**.

## Index

| Doc | Contents |
| --- | --- |
| [api-contract.md](./api-contract.md) | MVP REST contract (session cookie, JSON, error codes) |
| [frontend.md](./frontend.md) | Vite SPA: routes, `dist`, `VITE_API_URL` / `VITE_BACKEND_URL` |
| [architecture.md](./architecture.md) | System context, containers, security/RLS, deploy topology |
| [user-flows.md](./user-flows.md) | Signup+verify, login, create workspace, join/open channel, send message, logout |
| [sequence-auth.md](./sequence-auth.md) | Signup, login, verified session, unauthorized access |
| [sequence-messaging.md](./sequence-messaging.md) | Load channels, send message, list messages (authz + RLS) |
| [erd.md](./erd.md) | PostgreSQL entity-relationship diagram |
| [deployment.md](./deployment.md) | Local and production: env, Vite `dist`, Gradle JAR |
| [release.md](./release.md) | Branch, when to commit, annotated SemVer tags |
| [env.md](./env.md) | Environment variable catalog (names aligned with the repo) |
| [principles.md](./principles.md) | Engineering principles |

## Stack (as of this writing)

| Layer | Actual technology |
| --- | --- |
| API | Spring Boot 4 (`com.sankar.core`), Java 17, Gradle (`./gradlew`) |
| Web | Vite + React 19 in `frontend/connectify` (Turbo monorepo, package manager **bun**) |
| Data | PostgreSQL 16, Flyway under `src/main/resources/db/migration` |
| Session | Servlet `HttpSession` + `JSESSIONID` cookie (not JWT) |
| Isolation | PostgreSQL RLS + Java `RlsContext` / `RlsConnectionInterceptor` / `RlsControllerGuardAspect` |
| Mail (optional) | SMTP via Spring Mail; local Mailpit on compose |
| Objects (optional) | RustFS (S3-compatible) for attachments |

## What is true now vs remaining work

**Implemented**

- Email/password signup, 6-digit email verify, login (verified only), logout, `GET /api/auth/me`
- Session cookie auth (`SessionAuthenticationFilter`)
- Workspace APIs: create (seeds public `#general`), list, members, invites
- Named channel APIs: public/private (`is_private`), directory, join, auto-join on open/send/list for public channels
- Message APIs: `POST /api/chat/messages`, `GET /api/chat/channels/{id}/messages`
- **Three-pane SPA:** auth, workspace gate (`/`), shell `/w/:workspaceId/c/:channelId` (sidebar, transcript, composer, members), create/list channels, DMs, logout. Polls REST (does not use STOMP)
- `bun run build` → `frontend/connectify/apps/web/dist`
- RLS policies on selected tables (not FORCE — see Open risk)

**MVP target (not done)**

- Package `dist` into the backend JAR; CI still builds deleted `src/ui/message`
- Forgot-password and social login in the SPA (disabled placeholders; APIs exist)

**Open risk (security hardening not finished)**

- `/ws/**` is `permitAll`; STOMP topics are not membership-gated
- RLS is `ENABLE` without `FORCE`; Compose `postgres` owner **bypasses** policies
- Attachment upload/download is IDOR (any session, any `attachmentId` / `messageId`; `attachments` has no RLS)

See [architecture.md](./architecture.md#implemented-vs-mvp-target) for the full gap list.
