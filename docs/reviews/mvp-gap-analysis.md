# MVP gap analysis — Slack-like org collaboration

**Superseded for SPA UI and for WS/RLS/attachment hardening:** three-pane SPA is **Implemented**; `/ws/**` is authenticated with STOMP ACLs; FORCE RLS + `connectify_app`; attachments check channel membership. Channel directory `GET /api/workspaces/{id}/channels` is **Implemented** (Hibernate/`channel_type` 500 fixed); `GET .../recent` is DMs only, not a list-500 workaround. See [architecture.md](../architecture.md). Residual risks: `postgres` pool bypass, no cross-tenant Hibernate IT, per-JVM rate limits, 6-digit codes, Flyway-embedded `connectify_app` password, CSRF off by design, JAR/`dist` packaging, forgot-password/social UI.

Target: a **releasable** internal collaboration MVP (one product, multi-workspace): sign in, create/join a workspace, see channels, send and read messages in real time, invite teammates.

This review is of a **past snapshot** (SPA auth + API, placeholder Home). Security detail lives in [security-and-quality.md](./security-and-quality.md).

Tenant name in code is **workspace**, not “organization”. Keep it that way.

**Fixes applied by this review:** none.

---

## Scoreboard

| Slack-like slice | Backend API | Realtime | SPA UI | Ship-ready? |
| --- | --- | --- | --- | --- |
| Email signup + verify + login + logout | Yes (uncommitted `/me` + `/logout`) | n/a | Yes (new auth pages) | Almost (see OAuth / tests) |
| GitHub OAuth | Partial (login works; user row lazy; `/me` blind) | n/a | Buttons disabled | No |
| Forgot / reset password | Yes | n/a | Button disabled | No |
| Create / list / update workspace | Yes | n/a | No | No |
| Invite by email / invite link | Yes (permission bugs) | n/a | No | No |
| Public channels (create, list, join) | **Missing** | n/a | No | No |
| DMs / named groups | Yes (`POST /api/chat/dm`, `/group`) | n/a | No | No |
| Message send / history / search | Yes | Broadcast **insecure** | No | No |
| Presence / typing / read receipts | Partial APIs + WS | Unauthenticated topics | No | No |
| File attachments | Yes (IDOR) | n/a | No | No |
| Notifications | Queue + entity | User queues | No | No |
| Package SPA into JAR / 12-factor prod | Partial profiles | n/a | Dist not wired | No |

---

## Blockers for a releasable product

These are the items that prevent calling a build “MVP” even if the auth screens look finished.

### B1. [blocker] There is no collaboration UI

**Files:** `frontend/connectify/apps/web/src/pages/Home.tsx`, `App.tsx`

Signed-in users get a placeholder (“Your workspace is coming soon”). No workspace switcher, channel sidebar, message pane, composer, invite modal, or search. Auth is a gate in front of an empty product.

**Minimum SPA to ship**

1. Workspace list + create (`GET/POST /api/workspaces`).
2. Channel list for the selected workspace (requires B2).
3. Message history + composer (`GET /api/chat/channels/{id}/messages`, `POST /api/chat/messages`) with STOMP for new messages **after** WS is locked down.
4. Invite teammate (email or link).
5. Sign out (already on Home).

Keep routing under `AuthGuard`. Do not collapse unknown paths to `/` (see security review) or workspace deep links will die.

### B2. [blocker] No Slack-style public channel API

**Files:** `ChatController.java`, `ChannelType.java` (`DM`, `GROUP`, `CHANNEL`, `ANNOUNCEMENT`), `ChatService.getOrCreateDM` / `getOrCreateGroup`

The UI cannot list “channels in this workspace.” Available reads:

- `GET /api/chat/workspaces/{workspaceId}/recent` — channels the user is **already a member of**, ordered by activity.
- `GET /api/chat/channels/{channelId}` — one channel if already a member.

Creates:

- DM between two workspace members.
- Ad-hoc `GROUP` from a member id list.
- **No** create `CHANNEL` / `ANNOUNCEMENT`, **no** list public channels, **no** join/leave public channel.

A Slack MVP is “#general + #random + DMs”, not only private groups. `getOrCreateGroup` also double-adds the caller if they appear in `memberIds`.

**Fix:** `POST /api/workspaces/{id}/channels` (type `CHANNEL`, unique name per workspace — constraint already exists), `GET` channel directory (public + member private), `POST .../channels/{id}/join` for public channels. Seed `#general` on workspace create.

### B3. [blocker] Realtime cannot ship on the current WebSocket

**Files:** `SecurityConfig.java`, `WebSocketMessageBrokerConfig.java`, `MessageQueueProcessor.java`

Messages are fanned out to `/topic/channel.{id}` with SockJS origins `*` and `/ws/**` permitAll. Shipping the composer against this stack leaks every tenant’s chat. Treat WS lockdown as a **product** blocker, not a polish item. Details and patch shape: [security-and-quality.md](./security-and-quality.md) finding 1.

Until then, a polling-only MVP (`GET` messages on an interval) is safer than opening STOMP.

### B4. [blocker] Tenant isolation is not real

RLS is documented as defense-in-depth but does not apply to Hibernate connections, is not `FORCE`d, and runs as table owner. Attachments have no RLS and no membership check. A second company on the same DB is not isolated. See security review findings 2–3.

Do not market “workspaces are private” until a test proves user A cannot read user B’s messages/files.

### B5. [blocker] Deploy/CI does not produce the app you develop

| Gap | Where | Impact |
| --- | --- | --- |
| Default profile `dev` requires **gitignored** `application-dev.yml` | `application.yml`, `.gitignore` | Fresh clone `bootRun` fails (`frontend.url`, datasource, `email.password`) |
| CI builds `src/ui/message` | `.github/workflows/build.yml` | Path does not exist; Vite app is `frontend/connectify` |
| `./gradlew build -x test` | same | No regression net |
| SPA not copied into the JAR | `build.gradle`, gitignored `src/main/resources/static/` | Prod JAR has no UI; Boot permits `/`, `/index.html`, `/assets/**` as if it did |
| Compose is infra-only | `docker-compose.yml` | Documented and fine; JAR + `FRONTEND_URL` still undefined as a single artifact |
| `prod` cookie `Secure=true` | `application-prod.yml` | Correct for HTTPS; SPA and API must share a site or a reverse proxy (Vite proxy is **dev only**) |
| Health only | `application.yml` actuator | OK; no readiness of mail/storage |

**12-factor minimum:** commit `application-dev.yml.example` (no secrets); CI `bun run build` in `frontend/connectify` then copy `apps/web/dist/**` → `static/`; `bootJar` that; one `FRONTEND_URL`; env-only secrets; stop requiring GitHub Environment `production` on PRs.

---

## Major product gaps (not blockers if you slip them one sprint, but not “Slack-like”)

### P1. [major] Auth product holes (uncommitted SPA)

| Gap | File | Notes |
| --- | --- | --- |
| OAuth not in the UI | `AuthFormControls.SocialProviders` | Backend GitHub login exists; `/me` will not see it |
| Forgot password disabled | `LoginForm.tsx` | API `forgot-password` / `reset-password` ready |
| Verify step is in-memory only | `AuthPage.tsx` `pendingVerificationEmail` | Refresh: user signs in, gets `16102`, form returns — OK. Bookmarkable `/verify` would be better |
| No post-login workspace bootstrap | `Home.tsx` | After first verify, user has **zero** workspaces. Slack forces “create or join” |
| Profile/username | `UserController` `/username` | `profileComplete` is returned but never prompted |

**Recommended first-run:** after `verifyEmail` / login, if `GET /api/workspaces` is empty, full-screen “Create workspace” or “Paste invite link” — not the current Home placeholder.

### P2. [major] Messaging semantics vs Slack

- No threads (only `replyToId` on the same channel).
- No channel topic/description, starring, mute, or unread badge UI (unread counts exist on `ChannelMember`).
- No edit/delete message APIs.
- `SendMessageRequest.attachmentIds` is unused; upload requires an existing `messageId` (awkward UX: must create message then attach).
- Search API exists (`GET /api/chat/search`); no UI.
- Idempotent keys exist; the SPA client does not send them.
- `markAsRead` query param `lastReadMessageId` is ignored.

### P3. [major] Org admin

- Roles `OWNER` / `ADMIN` / `MEMBER` exist; no UI.
- Email invite is not restricted to admins (any member).
- Invite-link `role` can be `OWNER` (privilege escalation).
- No guest accounts, no SSO beyond unfinished GitHub, no SCIM (all **beyond MVP** — do not start).
- Workspace delete is OWNER-only (good) but no confirmation UI.

### P4. [major] Tests and failure modes

No `src/test`. No frontend tests. Known failure modes with no coverage:

- Unverified login (`16102`) → verify form
- Invalid code (`16103`)
- Duplicate email (`16100`)
- Network down (`ApiError` status 0) — UI handles copy, untested
- Session expiry mid-navigation (401 on `/me` after load: user stuck until refresh; no axios interceptor to bounce to `/login` on later 401s)
- Mailpit down: signup still inserts a user then fails on send (transactional?) — `signup` sends email in the same `@Transactional`; SMTP failure can roll back the user or leave a user without a code depending on exception timing. **Verify this path.**

### P5. [major] Frontend architecture for the next slice

Current stack is enough for auth: `apiRequest` + `AuthProvider` + guards. Missing for chat:

- Workspace/channel selection in context (or URL: `/w/:workspaceId/c/:channelId`)
- STOMP client (and auth cookies on the upgrade)
- Optimistic send + idempotentKey
- 401 interceptor → `logout` + `Navigate` to `/login` with `from`
- No design-system usage of `@workspace/ui` on auth pages (hard-coded Tailwind). Fine for now; chat should pick one system and stick to it

`react-router` is declared on the **monorepo root** `frontend/connectify/package.json`, not on `apps/web`. Hoisting works with bun; still declare it on the app that imports it.

---

## Minor / industry-standard

| Item | Severity | Notes |
| --- | --- | --- |
| Error codes mixed 5-digit strings vs `"INTERNAL_SERVER_ERROR"` | minor | SPA `ErrorCodes` map is the contract; keep it stable |
| `USER_NOT_EXIST` for missing session | minor | Use `16108` |
| No pagination total on messages (only `hasMore`) | minor | OK for MVP infinite scroll |
| Presence is a boolean on `users` | minor | Fine for MVP; not multi-device accurate |
| `DemoController` | minor | Delete |
| OpenAPI OAuth scheme ≠ GitHub login | minor | Disable in prod (already); fix or drop in docker |
| Password policy length-only | minor | Add a note in signup copy; optional zxcvbn later |
| Accessibility of future chat | minor | Principles already list keyboard + live regions; composer must not trap focus |

Uncommitted auth a11y is **ahead** of the rest of the app (labels, alerts, loading spinner `role="status"`). Do not regress that on the chat shell.

---

## Uncommitted auth work vs MVP

Treat the in-progress auth PR as **foundational**, not the MVP:

**Keep:** Vite proxy, `AuthProvider` session load, `GuestGuard` / `AuthGuard`, verify-email auto-login, `201` signup, validation error JSON, filter-registration fix, session rotation.

**Still required in that PR or immediately after:** `/me` for OAuth or hide GitHub; `starter-validation`; non-enumerating resend; logout cookie clear; tests for login/verify/me.

**Do not expand that PR** into workspaces/chat. Those need new pages and the channel API (B2). Parallelize: one track locks WS + RLS + attachments; one track adds channel REST + `#general`; one track builds the three-pane UI against a hardened API.

---

## Suggested MVP cut (what to say “no” to)

**In:** email auth, one-or-more workspaces, public channels + DMs, messages, invites, basic search, presence optional.

**Out of first release:** threads, huddles, apps/bots, emoji reactions, canvas, guest SSO, mobile native, notification center UI, message edit/delete, GitHub OAuth (until `/me` is fixed).

---

## Action order for the team

1. Lock WS + RLS + attachments (security blockers).  
2. Channel directory + create + `#general`.  
3. Three-pane SPA against REST; poll if WS not ready.  
4. Empty-state “create or join workspace” after login.  
5. CI: real frontend + tests + static copy into JAR.  
6. Only then: STOMP in the SPA, forgot-password UI, GitHub.  
