# Connectify design docs

**Browser viewer:** [index.html](./index.html) — from this folder run `python3 -m http.server 8000` (or `npx --yes serve -p 8000`) and open http://localhost:8000/. Markdown in this folder stays the source of truth.

Internal collaboration product (Slack-like). These documents describe the **current codebase** and remaining gaps. Labels:

| Label | Meaning |
| --- | --- |
| **Implemented** | Present in this repo today |
| **MVP target** | Still required to ship / operate; not done yet |
| **Beyond MVP** | Backend capability that exists but is out of the first UI slice |
| **Open risk** | Security finding still unfixed; do not treat as done because the API or UI exists |

The tenant entity is a **workspace** (`workspaces` table). Product language “organization” maps to workspace. Do not introduce a separate Organization table.

HTTP shapes: **[api-contract.md](./api-contract.md)**. SPA: **[frontend.md](./frontend.md)**. Example UI: **[screenshots](./screenshots/)** in the [root README](../README.md#screenshots).

## Screenshots

Captured from the local SPA and this HTML viewer. Full captions: [root README](../README.md#screenshots).

![App shell with #general](./screenshots/shell-general.png)

![Docs ERD](./screenshots/docs-erd.png)

- [Login](./screenshots/login.png) · [Signup](./screenshots/signup.png) · [Verify email](./screenshots/verify-email.png)
- [Workspace gate](./screenshots/workspace-gate.png) · [Create channel](./screenshots/create-channel.png) · [Members](./screenshots/members.png)
- [DM](./screenshots/dm.png) · [Group](./screenshots/group.png) · [Docs — Architecture](./screenshots/docs-architecture.png)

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
| [local-run.md](./local-run.md) | Clone/run scripts: `setup-local`, `run-local`, `watch-build-host` |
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
| Isolation | PostgreSQL FORCE RLS + role `connectify_app` + `RlsAwareDataSource` GUCs |
| Mail (optional) | SMTP via Spring Mail; local Mailpit on compose |
| Objects (optional) | RustFS (S3-compatible) for attachments |

## What is true now vs remaining work

**Implemented**

- Email/password signup, 6-digit email verify, login (verified only), logout, `GET /api/auth/me` (session **and** GitHub OAuth treated as signed-in/verified)
- Session cookie auth (`SessionAuthenticationFilter`); Bean Validation on the classpath; in-memory auth rate limits (`16109`)
- Workspace APIs: create (seeds public `#general`), list, members, invites
- Named channel APIs: public/private (`is_private`), directory, join, auto-join on open/send/list for public channels
- Message APIs: `POST /api/chat/messages`, `GET /api/chat/channels/{id}/messages`
- **WebSocket:** `/ws/**` authenticated; SockJS origin = `FRONTEND_URL`; STOMP CONNECT/SUBSCRIBE/SEND ACL by channel membership
- **RLS:** `FORCE ROW LEVEL SECURITY`; Hibernate pool GUCs via `RlsAwareDataSource`; runtime role `connectify_app` (`NOSUPERUSER`, `NOBYPASSRLS`)
- **Attachments:** channel membership checks + RLS via parent message
- **Three-pane SPA:** auth, workspace gate (`/`), shell `/w/:workspaceId/c/:channelId` (sidebar, transcript, composer, members), create/list channels, DMs, logout. Polls REST (does not use STOMP)
- `bun run build` → `frontend/connectify/apps/web/dist`

**MVP target (not done)**

- Package `dist` into the backend JAR; CI still builds deleted `src/ui/message`
- Forgot-password and social login in the SPA (disabled placeholders; APIs exist)

**Open risk (operational / residual)**

- Connecting as `postgres` still bypasses FORCE RLS — the **app pool must** use `connectify_app` (`SPRING_DATASOURCE_USERNAME`). Flyway may keep using `postgres` (`FLYWAY_USER`)
- No cross-tenant Hibernate integration test
- Rate limiter is per-JVM; verification codes remain 6 digits
- `connectify_app` password is in the Flyway migration — rotate outside local/dev
- CSRF still off by design (`SameSite=Lax` + first-party cookie)

See [architecture.md](./architecture.md#implemented-vs-mvp-target) for the full gap list.
