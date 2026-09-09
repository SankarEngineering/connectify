# Connectify API contract (MVP)

Session cookie auth. Send `credentials: "include"` (or `Cookie`) on every request. JSON request/response unless noted. Errors from `GlobalExceptionHandler`:

```json
{ "timestamp": "2026-09-09T07:00:00Z", "status": 401, "code": "16108", "message": "You are not signed in" }
```

`code` is a numeric string from `ErrorCode`. SPA origin is **only** `FRONTEND_URL` (default `http://localhost:3000`); Vite proxies `/api` and `/ws` so the session cookie stays first-party. The three-pane app is **Implemented** ([frontend.md](./frontend.md)): `VITE_BACKEND_URL` (dev proxy), `VITE_API_URL` (split-host builds).

**CSRF:** HTTP CSRF tokens are not used. The session cookie is `HttpOnly` + `SameSite=Lax` and is not sent on cross-site POSTs. Do not change it to `SameSite=None`.

**Rate limits:** signup/login/verify/resend/forgot/reset are throttled per IP and per email (`16109`).

Organizations in this product are **workspaces**.

GitHub OAuth (`/oauth2/authorization/github`) establishes the same session as password login. `GET /api/auth/me` and `GET /api/user/me` both work after OAuth.

---

## Auth — `/api/auth`

All of these are public except that `/me` returns 401 without a session.

### `POST /api/auth/signup` → 201

```json
{ "email": "ada@example.com", "password": "at-least-8-chars", "displayName": "Ada Lovelace" }
```

```json
{ "id": 1000000000, "email": "ada@example.com", "displayName": "Ada Lovelace", "username": null, "emailVerified": false, "profileComplete": false }
```

Does **not** start a session. A 6-digit code is emailed (or queued; with `EMAIL_ENABLED=false` it is still stored in `auth_tokens`).

### `POST /api/auth/verify-email` → 200 + `Set-Cookie: JSESSIONID`

```json
{ "email": "ada@example.com", "code": "123456" }
```

Same `AuthResponse` as signup, with `emailVerified: true`. Establishes the session.

### `POST /api/auth/login` → 200 + cookie

```json
{ "email": "ada@example.com", "password": "at-least-8-chars" }
```

Fails with `16102` if the email is not verified, `16101` if credentials are wrong.

### `GET /api/auth/me` → 200 or 401 (`16108`)

Returns `AuthResponse`.

### `POST /api/auth/logout` → 204

Invalidates the session.

### `POST /api/auth/resend-verification` → 200

```json
{ "email": "ada@example.com" }
```

```json
{ "message": "Verification code sent to your email" }
```

### `POST /api/auth/forgot-password` / `POST /api/auth/reset-password`

Forgot always returns 200 `{ "message": "..." }`. Reset body:

```json
{ "email": "ada@example.com", "code": "123456", "newPassword": "new-password" }
```

---

## Current user — `/api/user` (authenticated)

### `GET /api/user/me`

```json
{
  "user": { "id": 1, "email": "ada@example.com", "username": "ada", "displayName": "Ada Lovelace", "createdAt": "...", "profileComplete": true },
  "preferences": { "id": 1, "darkMode": false, "language": "en", "timezone": "UTC", "notificationsEnabled": true, "emailNotifications": true }
}
```

Also: `PUT /api/user/profile` `{ "displayName" }`, `PUT /api/user/username` `{ "username" }`, `GET /api/user/username/available?username=`, `GET|PUT /api/user/preferences`.

---

## Workspaces (orgs) — `/api/workspaces` (authenticated + email verified)

### `POST /api/workspaces` → 201

```json
{ "name": "Acme" }
```

```json
{ "id": 1, "name": "Acme", "createdById": 1, "createdByName": "Ada Lovelace", "createdAt": "..." }
```

Creates a public `#general` channel and adds the caller as `OWNER`.

### `GET /api/workspaces` → `{ "workspaces": [ WorkspaceResponse ] }`

### `GET /api/workspaces/{workspaceId}` → `{ "workspace": WorkspaceResponse, "members": [ WorkspaceMemberResponse ] }`

### `GET /api/workspaces/{workspaceId}/members`

```json
[{ "id": 1, "userId": 1, "userDisplayName": "Ada Lovelace", "userEmail": "ada@example.com", "role": "OWNER", "joinedAt": "..." }]
```

`role` is `OWNER | ADMIN | MEMBER | VIEWER`.

Also: `PUT /api/workspaces/{id}`, `DELETE /api/workspaces/{id}`, `POST /api/workspaces/{id}/members` `{ "userId", "role" }`, `PUT /api/workspaces/{id}/members/{userId}` `{ "role" }`, `DELETE /api/workspaces/{id}/members/{userId}`.

---

## Channels — authenticated + verified

### `POST /api/workspaces/{workspaceId}/channels` → 201

```json
{ "name": "engineering", "isPrivate": false, "memberIds": [] }
```

`memberIds` are extra members for **private** channels (creator is always added). Named channels use `type: "CHANNEL"`.

### `GET /api/workspaces/{workspaceId}/channels` → `{ "channels": [ ChannelResponse ] }`

Returns public channels in the org plus private channels the caller belongs to. DMs are omitted (use `/api/chat/dm`). Hibernate maps `ChannelType` to Postgres `channel_type` (the previous 500 on this GET is **fixed**).

### `GET /api/channels/{channelId}`

Opening a **public** channel auto-joins the caller.

### `GET /api/channels/{channelId}/members`

### `POST /api/channels/{channelId}/join` — public channels only

### `POST /api/channels/{channelId}/members` `{ "userId": 2 }`

### `DELETE /api/channels/{channelId}/members/{userId}` — leave or kick

### `ChannelResponse`

```json
{
  "id": 1,
  "workspaceId": 1,
  "name": "general",
  "type": "CHANNEL",
  "isPrivate": false,
  "createdAt": "...",
  "lastMessageAt": null,
  "lastMessageContent": null,
  "lastMessageSenderName": null,
  "unreadCount": 0,
  "members": [{ "userId": 1, "displayName": "Ada Lovelace", "username": "ada", "isOnline": false, "lastSeen": null }]
}
```

`type` is `DM | GROUP | CHANNEL | ANNOUNCEMENT`. Existing chat helpers remain: `POST /api/chat/dm`, `POST /api/chat/group`, `GET /api/chat/workspaces/{workspaceId}/recent`.

---

## Messages — `/api/chat` (authenticated + verified)

### `POST /api/chat/messages`

```json
{ "channelId": 1, "content": "hello team", "replyToId": null, "idempotentKey": null, "attachmentIds": [] }
```

```json
{
  "id": 1,
  "channelId": 1,
  "senderId": 1,
  "senderName": "Ada Lovelace",
  "senderUsername": "ada",
  "content": "hello team",
  "sentAt": "2026-09-09T10:00:00Z",
  "replyToId": null,
  "replyToContent": null,
  "status": "SENT",
  "attachments": []
}
```

Public-channel members of the workspace are auto-joined on first send/list so RLS can allow the row.

### `GET /api/chat/channels/{channelId}/messages?page=0&size=50`

```json
{ "messages": [ MessageResponse ], "hasMore": false }
```

Messages are chronological (oldest first). `size` is clamped to 1–100.

Attachments: `POST /api/attachments/upload/{messageId}` and `GET /api/attachments/{id}` require the caller to be allowed on that message's channel.

---

## WebSocket (STOMP + SockJS)

Requires the same authenticated, verified session cookie. Handshake origin is `FRONTEND_URL` only.

- Endpoints: `/ws/chat` and `/ws` (SockJS)
- App send: `/app/chat.send`, `/app/chat.typing.{channelId}`, `/app/chat.read.{channelId}`, `/app/presence.heartbeat`
- Subscribe: `/topic/channel.{channelId}` (and `.typing` / `.read`) — **denied unless you can access that channel**
- User queues: `/user/queue/errors`, `/user/queue/message-status`

Unauthenticated CONNECTs are rejected. Do not subscribe to arbitrary `/topic/**`.

---

## Error codes the SPA should branch on

| Code | Meaning |
| --- | --- |
| 16100 | Email already registered |
| 16101 | Invalid email/password |
| 16102 | Email not verified |
| 16103 | Bad/expired verification code |
| 16108 | Not signed in |
| 16109 | Rate limited |
| 13000 | Workspace not found |
| 13002 | Not a workspace member |
| 17000 | Channel not found |
| 17001 | Channel name taken |
| 17002 | Not a channel member |
| 20001 | Validation error |

Health: `GET /actuator/health`. OpenAPI when not prod: `/swagger-ui.html`.
