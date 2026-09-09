# Engineering principles

These constrain design and review. They are not aspirations for later.

## 1. Tenant isolation

A **workspace** is the tenancy boundary. A user may belong to many workspaces. Data that belongs to a workspace is reachable only through membership.

Enforced in layers (defense in depth):

1. **API authz** — services check `workspace_members` / `channel_members` and throw `ACCESS_DENIED` (`ErrorCode.19000`).
2. **PostgreSQL RLS** — policies on `workspace_members`, `channels`, `channel_members`, `messages`, `notifications`, `invite_links` use `current_app_user_id()` from `SET LOCAL app.current_user_id`.
3. **Request guard** — `RlsControllerGuardAspect` rejects non-auth controllers when `RlsContext` is empty.

Do not query another workspace “just because the ID is known.” Do not add a second tenancy model named Organization.

Public named channels (`is_private = false`, including `#general`) are visible to every workspace member; the API auto-joins `channel_members` on open/send/list so message RLS can apply. Private channels and DMs stay membership-only.

**Open risk:** RLS is `ENABLE` without `FORCE`. The table-owning role (compose uses `postgres`) bypasses RLS. Until a non-owner runtime role and `FORCE ROW LEVEL SECURITY` land, Java authz is the real control. Same owner bypass applies to scheduled processors.

**Open risk:** `/ws/**` is `permitAll`; STOMP topics are not membership-gated.

**Open risk:** attachment upload/download is IDOR (`attachments` has no RLS).

## 2. Least privilege

- Public HTTP surface is only `/api/auth/**`, health, (dev) OpenAPI, and static SPA assets. Everything else requires an authenticated session. **Open risk:** `/ws/**` is also `permitAll`.
- Channel **messages** require a `channel_members` row (`messages_*` RLS). Public channels get that row via auto-join; they do not skip RLS.
- Invite-link admin APIs require `OWNER` or `ADMIN`.
- Email/password users cannot log in until `email_verified = true`.
- Passwords are BCrypt. Verification codes are 6 digits, 15 minutes, single-use (`auth_tokens`).
- Session cookie: `HttpOnly`, `SameSite=Lax`. `Secure` is true on the `prod` profile.

Do not expose stack traces or “user exists” on forgot-password. Do not put secrets in git (`.env`, `application-dev.yml`, and `/src/main/resources/static/` are gitignored).

## 3. Layered backend

```
HTTP / STOMP
  → Controller (DTO in/out, session principal)
    → Service (@Transactional, authz, RLS session var)
      → Spring Data JPA repository
        → PostgreSQL (schema via Flyway only)
```

- Controllers do not run SQL.
- Schema changes are Flyway migrations (`ddl-auto: validate`).
- Cross-cutting auth and RLS live in `com.sankar.core.config`, not in each handler.
- Async side effects (email, WS broadcast, unread counts) go through `event_queue`, not the request thread’s happy path beyond persist.

## 4. API-first

The SPA is a client of `/api/**`. Canonical shapes: **[api-contract.md](./api-contract.md)** (JSON plus `credentials: "include"`).

- Error body: `{ timestamp, status, code, message }` from `GlobalExceptionHandler`.
- Auth codes used by the web app: `16100`–`16108` (see `ErrorCode` and `frontend/connectify/apps/web/src/lib/api.ts`).
- OpenAPI (`springdoc`) is for developers on `dev`/`docker`; disabled on `prod`.
- The UI must not invent resources the API does not expose. Workspace, channel, and message REST plus the three-pane SPA are **Implemented**. Forgot-password and social login remain SPA placeholders.

## 5. Accessibility

Auth screens bind labels to inputs, announce field errors (`aria-invalid`, `aria-describedby`), expose password visibility, and mark loading state (`role="status"`).

The three-pane shell **Implemented**: skip link to the transcript, ⌘/Ctrl+K jump-to-channel, member panel toggle, composer, `role="log"` + `aria-live="polite"` on the message list. Keep contrast and unread-vs-read independent of color when adding chrome.

## 6. No secrets in git

| Keep out of git | How |
| --- | --- |
| `.env` | gitignored; compose reads `RUSTFS_*` from it |
| `src/main/resources/application-dev.yml` | gitignored local profile (port `10000`, local DSN) |
| OAuth client secret, DB password, SMTP password | env / secret store; `application-prod.yml` uses `${…}` |
| Built SPA | `/src/main/resources/static/` is gitignored; copy `dist` at package time |

`.env.example` and [env.md](./env.md) document **names**, not production values. Do not commit real keys. The checked-in `.env.example` currently contains default RustFS keys used by local compose — treat them as local-only, never as production.

## 7. Session, not bearer tokens

Identity for the MVP is a server session (`userId`, `userEmail` attributes) reconstituted by `SessionAuthenticationFilter` as `ROLE_USER`. Do not add a parallel JWT for the browser SPA unless a native client appears.

GitHub OAuth is **Implemented** on the API (`oauth2Login`) and **MVP target** on the SPA (social buttons are disabled placeholders for Google / Microsoft / SSO, and they do not call `/oauth2/authorization/github`).
