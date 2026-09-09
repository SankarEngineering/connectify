# Messaging sequences

HTTP shapes: [api-contract.md](./api-contract.md). Workspace/channel/message REST and the three-pane SPA (`/w/:workspaceId/c/:channelId`) are **Implemented**. The SPA polls HTTP; STOMP is authenticated and membership-gated on the API.

All chat HTTP APIs require a **verified** session (`CurrentUserService.requireVerifiedUser()`), Security authentication, and `RlsContext` (`RlsControllerGuardAspect`). Hibernate connections get `app.current_user_id` from `RlsAwareDataSource` on checkout.

Defense in depth (HTTP):

1. Java: workspace membership; private/DM/GROUP require `channel_members`; public named channels auto-join workspace members (`ensureCanPost` / `getChannel`)
2. FORCE RLS on `channels`, `channel_members`, `messages`, `attachments` when the pool user is `connectify_app`

Message **select** RLS: `channel_id IN (SELECT channel_id FROM channel_members WHERE user_id = current_app_user_id())`.  
Message **insert** RLS: same, **and** `sender_id = current_app_user_id()`. Public auto-join exists so those policies can succeed.

**Open risk (residual):** connecting as `postgres` bypasses FORCE RLS — `SPRING_DATASOURCE_USERNAME` must be `connectify_app`. No cross-tenant Hibernate IT. Processors set `app.system=true` for queue work.

---

## Load channels

The SPA sidebar loads named rooms from `GET /api/workspaces/{workspaceId}/channels` (`chatApi.listWorkspaceChannels`). That directory used to 500 (Hibernate `ChannelType` vs Postgres `channel_type`); **fixed** in `3622638`. `GET /api/chat/workspaces/{id}/recent` is only for the DM list, not a required fallback for named channels.

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant SPA as SPA AppShell
  participant Sec as Security + Session filter
  participant RLSF as RlsContextFilter
  participant Guard as RlsControllerGuardAspect
  participant Ch as ChannelController
  participant Svc as ChannelService
  participant Int as RlsConnectionInterceptor
  participant DB as PostgreSQL

  User->>SPA: Open /w/workspaceId/c/channelId
  SPA->>Sec: GET /api/workspaces/{id}/channels Cookie
  Sec->>RLSF: userId from session
  RLSF->>RLSF: RlsContext.setCurrentUserId
  RLSF->>Guard: proceed
  Guard->>Ch: RLS present
  Ch->>Ch: requireVerifiedUser
  Ch->>Svc: listChannels(workspaceId, user)
  Svc->>Int: @Transactional
  Int->>DB: SET LOCAL app.current_user_id = userId
  Svc->>DB: workspace_members for user+workspace
  alt not a member
    Svc-->>SPA: 403 USER_NOT_MEMBER 13002
  else member
    Svc->>DB: named channels where is_private=false OR user in channel_members
    Note over DB: DMs omitted. Enum maps to channel_type.
    DB-->>Svc: Channel rows
    Svc-->>SPA: 200 { channels: [ ChannelResponse ] }
  end
  RLSF->>RLSF: RlsContext.clear
```

Open: `GET /api/channels/{channelId}` (auto-join public). Create named: `POST /api/workspaces/{id}/channels`. DMs: `POST /api/chat/dm` plus `GET /api/chat/workspaces/{id}/recent` for the DM sidebar.

---

## Send message

Persist + enqueue; HTTP returns the saved message. Broadcast is async (~1s scheduler). Public auto-join happens **before** insert so RLS can allow the row.

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant SPA as SPA ChannelView
  participant Chat as ChatController
  participant Svc as ChatService
  participant Int as RlsConnectionInterceptor
  participant DB as PostgreSQL
  participant Q as event_queue
  participant Proc as MessageQueueProcessor
  participant WS as STOMP /topic/channel.id

  User->>SPA: Send
  SPA->>Chat: POST /api/chat/messages {channelId, content, idempotentKey?}
  Note over Chat: verified session + RlsContext
  Chat->>Svc: sendMessage(userId, request)
  Svc->>Int: SET LOCAL app.current_user_id
  opt idempotentKey present
    Svc->>DB: find by sender_id + idempotent_key
    alt hit
      Svc-->>SPA: existing MessageResponse
    end
  end
  Svc->>DB: load channel
  Svc->>Svc: ensureCanPost
  alt already channel member
    Svc->>Svc: continue
  else public named + workspace member
    Svc->>DB: INSERT channel_members
  else private or DM or GROUP
    Svc-->>SPA: 403 NOT_CHANNEL_MEMBER 17002
  end
  Svc->>DB: INSERT messages
  Note over DB: messages_insert_policy member + sender_id = current user
  alt RLS reject
    DB-->>Svc: empty insert / error
  else ok
    Svc->>DB: UPDATE channels.last_message_at
    Svc->>Q: INSERT MESSAGE payload messageId
    Svc-->>SPA: 200 MessageResponse
    Proc->>Q: poll PENDING MESSAGE
    Proc->>DB: load message (app.system=true bypass policies)
    Proc->>WS: NEW_MESSAGE
    Note over WS: Subscribe ACL: channel membership
    Proc->>DB: increment unread except sender
    Proc->>DB: notifications for offline members
  end
```

---

## List messages

`GET /api/chat/channels/{channelId}/messages?page=0&size=50` — same `ensureCanPost` auto-join as send. Page reversed to chronological order. `size` clamped 1–100.

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant SPA as SPA ChannelView
  participant Chat as ChatController
  participant Svc as ChatService
  participant Int as RlsConnectionInterceptor
  participant DB as PostgreSQL

  User->>SPA: Open channel history
  SPA->>Chat: GET /api/chat/channels/{channelId}/messages
  Chat->>Svc: getMessages(userId, channelId, page, size)
  Svc->>Int: SET LOCAL app.current_user_id
  Svc->>Svc: ensureCanPost (auto-join public)
  alt private and not member
    Svc-->>SPA: 403 17002
  else member after auto-join
    Svc->>DB: SELECT messages WHERE channel_id ORDER BY sent_at DESC
    Note over DB: messages_select_policy uses channel_members
    Note over DB: FORCE RLS applies if pool user is connectify_app
    DB-->>Svc: page
    Svc-->>SPA: 200 { messages, hasMore }
  end
```

Java membership checks plus FORCE RLS (when the pool is `connectify_app`) both apply. Logging in as `postgres` still bypasses RLS.
