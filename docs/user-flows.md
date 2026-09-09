# User flows

Flows the MVP must support. Each diagram is labeled **Implemented**, **Partial**, or **MVP target**. HTTP details: [api-contract.md](./api-contract.md).

Tenant name in the product copy may say “organization”; the API and schema say **workspace**.

---

## 1. Signup and verify email — Implemented

SPA: `/signup` → `SignupForm` → verify step (`VerifyEmailForm`) on the same page. API: `POST /api/auth/signup`, `POST /api/auth/verify-email`. Signup does **not** start a session. Verify does.

```mermaid
flowchart TB
  start([Open /signup]) --> fill[Enter display name, email, password]
  fill --> val{Client validation\nemail, password ≥ 8, match}
  val -->|fail| fill
  val -->|ok| post["POST /api/auth/signup"]
  post --> exists{16100 email exists?}
  exists -->|yes| fill
  exists -->|created 201| code[Show verify form\ncheck email / Mailpit / logs]
  code --> enter[Enter 6-digit code]
  enter --> verify["POST /api/auth/verify-email"]
  verify --> bad{16103 invalid/expired?}
  bad -->|yes| resend[Resend via /api/auth/resend-verification]
  resend --> code
  bad -->|ok| session[Set-Cookie JSESSIONID\nuserId + userEmail in session]
  session --> home[Navigate to /]
```

If `app.email.enabled` is false (local default), the code is written to the API log, not SMTP.

---

## 2. Login — Implemented

SPA: `/login`. Unverified accounts (`16102`) switch to the verify form. OAuth-only accounts (`16107`) are rejected with a message to use social login (social UI still **MVP target**).

```mermaid
flowchart TB
  start([Open /login]) --> guest{Already session?}
  guest -->|yes GuestGuard| home[/]
  guest -->|no| form[Email + password]
  form --> post["POST /api/auth/login"]
  post --> creds{16101 bad credentials?}
  creds -->|yes| form
  creds --> oauth{16107 USE_OAUTH_LOGIN?}
  oauth -->|yes| form
  oauth --> unverified{16102 EMAIL_NOT_VERIFIED?}
  unverified -->|yes| verify[Verify-email form]
  unverified -->|ok| session[establishSession]
  session --> dest{Return URL from AuthGuard?}
  dest -->|yes| deep[Navigate there]
  dest -->|no| home2[WorkspaceGate /]
```

“Remember me” and “Forgot password?” are visible; remember-me is not persisted, forgot-password is disabled. Password-reset **API** is Implemented; **UI is MVP target**.

---

## 3. Create organization (workspace) — Implemented

SPA: after login, `/` (`WorkspaceGate`) lists workspaces; if empty, a create form. Then navigate to `/w/{id}/c/{channelId}` (`#general` or last channel).

Contract: [api-contract.md](./api-contract.md). `POST /api/workspaces` `{ "name": "…" }` as a **verified** session. Creator becomes `OWNER`. A public named channel `#general` (`type: CHANNEL`, `isPrivate: false`) is created and the creator is added as channel `OWNER`.

```mermaid
flowchart TB
  start([Signed-in verified user]) --> gate["SPA / WorkspaceGate"]
  gate --> has{Workspaces?}
  has -->|yes| open["Navigate /w/id/c/channelId"]
  has -->|no| ui[Create workspace form]
  ui --> post["POST /api/workspaces"]
  post --> auth{Session + verified + RLS?}
  auth -->|no| unauth[401 / 403]
  auth -->|yes| svc[WorkspaceService.createWorkspace]
  svc --> ws[(INSERT workspaces)]
  svc --> mem[(INSERT workspace_members OWNER)]
  mem --> gen[ChannelService.createDefaultGeneralChannel]
  gen --> ch[(INSERT channels general public)]
  gen --> cm[(INSERT channel_members OWNER)]
  cm --> done[Return WorkspaceResponse]
  done --> open
```

---

## 4. Join or open a channel — Implemented (SPA + API)

SPA shell: `/w/:workspaceId/c/:channelId` — sidebar (`ChannelNav`), transcript, composer, members. Create channel and start DM are dialogs. Channel list currently uses `GET /api/chat/workspaces/{id}/recent`; create named channel uses `POST /api/chat/group`; open uses `GET /api/chat/channels/{id}`. Backend also exposes the named-channel directory/join APIs in [api-contract.md](./api-contract.md).

**Join a workspace** (then its channels): accept email invite `POST /api/invites/{id}/accept` or invite link `POST /api/invite-links/{token}/join` (**API Implemented**; no invite UI in the SPA yet — **Beyond first UI**).

```mermaid
flowchart TB
  start([Signed-in verified]) --> gate[WorkspaceGate]
  gate --> shell["/w/workspaceId/c/channelId"]
  shell --> list["GET /api/chat/workspaces/{id}/recent"]
  list --> pick{Pick existing?}
  pick -->|yes| open["GET /api/chat/channels/{channelId}"]
  open --> thread[Transcript + composer]
  pick -->|new named| create["POST /api/chat/group"]
  pick -->|new DM| dm["POST /api/chat/dm"]
  create --> thread
  dm --> thread
```

---

## 5. Send a message — Implemented (SPA + API)

SPA `Composer` → `POST /api/chat/messages` with `idempotentKey`. Transcript polls `GET .../messages` (~6s). Public-channel workspace members are auto-joined on first send/list (`ChatService.ensureCanPost`) so message RLS can insert/select. Private/DM/GROUP still require existing membership (`17002`).

STOMP `/app/chat.send` exists on the API but the SPA does not subscribe. **Open risk:** `/ws/**` is `permitAll` (see [architecture.md](./architecture.md#open-risk-security-hardening-unfinished)).

```mermaid
flowchart TB
  start([In /w/id/c/channelId]) --> compose[Type in Composer]
  compose --> rest["POST /api/chat/messages"]
  rest --> vis{Public named channel?}
  vis -->|yes, workspace member| autoJoin[Insert channel_members if missing]
  vis -->|private / DM / group| member{Already channel member?}
  member -->|no| deny[403 17002 NOT_CHANNEL_MEMBER]
  member -->|yes| insert
  autoJoin --> insert[(INSERT messages\nRLS: member + sender = self)]
  insert --> queue[(INSERT event_queue MESSAGE)]
  queue --> resp[200 MessageResponse]
  resp --> poll[SPA poll GET messages]
  resp --> async[Processor: WS + unread — SPA unused]
```

---

## 6. Logout — Implemented

Sidebar footer (`UserFooter`) calls `POST /api/auth/logout`, clears client user; `GuestGuard` allows `/login`.

```mermaid
flowchart TB
  start([Signed-in /]) --> click[Sign out]
  click --> post["POST /api/auth/logout"]
  post --> inv[session.invalidate\nSecurityContext.clear]
  inv --> ui[AuthProvider user = null]
  ui --> login[/login]
```

Spring Security `/logout` also invalidates the session and redirects to `frontend.url`.
