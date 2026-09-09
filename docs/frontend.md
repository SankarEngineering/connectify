# Frontend

The web app lives in `frontend/connectify` (Bun workspaces, Turbo, Vite + React 19). Package manager: **bun** (`packageManager: bun@1.4.0`).

The Slack-like three-pane UI is **Implemented**. It talks to the REST contract in [api-contract.md](./api-contract.md) over a session cookie (`credentials: "include"`). It does **not** use STOMP; the transcript polls HTTP (~6s). The API WebSocket path is authenticated and membership-gated; wiring the SPA to it is a product follow-up, not a security hole.

## Routes

| Path | Guard | Screen |
| --- | --- | --- |
| `/login`, `/signup` | `GuestGuard` | `AuthPage` (verify-email step after signup / `16102`) |
| `/` | `AuthGuard` | `WorkspaceGate` — last/first workspace, or create-workspace form if none |
| `/w/:workspaceId` | `AuthGuard` | Redirects into `#general` / last channel |
| `/w/:workspaceId/c/:channelId` | `AuthGuard` | `AppShell`: sidebar, transcript, composer, member panel |

Logout is the sidebar footer (`POST /api/auth/logout`). Channel create and start-DM are dialogs on the shell. Named rooms come from `GET /api/workspaces/{id}/channels` (directory 500 from Hibernate vs `channel_type` is **fixed**). `GET /api/chat/workspaces/{id}/recent` supplies DMs only. Forgot-password and social buttons remain **disabled placeholders**.

Example captures of these screens: [root README](../README.md#screenshots) and [docs README](./README.md#screenshots).

## Development

From `frontend/connectify`:

```bash
bun install
bun run dev
```

Vite listens on port **3000**. `/api`, `/oauth2`, `/login/oauth2`, and `/ws` are proxied to Spring Boot (`VITE_BACKEND_URL`, default `http://localhost:10000`) so `JSESSIONID` stays first-party.

## Production build (`dist`)

From `frontend/connectify`:

```bash
bun run build
```

Turbo typechecks and Vite-builds `apps/web`. Output:

```
frontend/connectify/apps/web/dist
```

Same from `apps/web`: `bun run build` (`tsc -b && vite build` → `./dist`).

Copying `dist` into the JAR / fixing CI is **not done** — see [deployment.md](./deployment.md). Until then, serve `dist` behind the API (same origin) or any static host. Same-origin is preferred for the session cookie. If the SPA is on another origin, set `VITE_API_URL` at **build** time and keep CORS/`FRONTEND_URL` aligned.

## Environment

Copy `frontend/connectify/apps/web/.env.example` to `.env` / `.env.local` as needed. `VITE_*` values are baked in at **build** time.

| Variable | When | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | Production (or any non-proxied build) | API origin prefix, no trailing slash. Empty/omit = same-origin `/api` (`src/lib/api.ts`) |
| `VITE_BACKEND_URL` | Dev (Vite proxy only) | Spring Boot origin. Default `http://localhost:10000` (`vite.config.ts`) |

Catalog: [env.md](./env.md).
