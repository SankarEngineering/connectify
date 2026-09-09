# Messaging sequences

HTTP shapes: [api-contract.md](./api-contract.md). Workspace/channel/message REST and the three-pane SPA (`/w/:workspaceId/c/:channelId`) are **Implemented**. The SPA polls HTTP; it does not open STOMP.

All chat HTTP APIs require a **verified** session (`CurrentUserService.requireVerifiedUser()`), Security authentication, and `RlsContext` (`RlsControllerGuardAspect`). `ChatService` / `ChannelService` methods used here are `@Transactional`, so `RlsConnectionInterceptor` runs `SET LOCAL app.current_user_id` before JPA.

Defense in depth (HTTP):

1. Java: workspace membership; private/DM/GROUP require `channel_members`; public named channels auto-join workspace members (`ensureCanPost` / `getChannel`)
2. RLS on `channels`, `channel_members`, `messages`

Message **select** RLS: `channel_id IN (SELECT channel_id FROM channel_members WHERE user_id = current_app_user_id())`.  
Message **insert** RLS: same, **and** `sender_id = current_app_user_id()`. Public auto-join exists so those policies can succeed.

**Open risk (hardening unfinished):**

- STOMP `/ws/**` is `permitAll`. Handshake specializes OAuth2. Topics `/topic/channel.{id}` are not membership-gated.
- RLS is not `FORCE`; Compose `postgres` owner bypasses policies. Processors also run as owner.
- Attachment upload/download is IDOR (`attachments` has no RLS; controller does not check channel membership).

---

## Load channels

The SPA sidebar calls `GET /api/chat/workspaces/{workspaceId}/recent` (`chatApi.listChannels`). Named-channel directory `GET /api/workspaces/{id}/channels` exists on the API but is not what the shell uses today.

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant SPA as SPA AppShell
  participant Sec as Security + Session filter
  participant RLSF as RlsContextFilter
  participant Guard as RlsControllerGuardAspect
  participant Chat as ChatController
  participant Svc as ChatService
  participant Int as RlsConnectionInterceptor
  participant DB as PostgreSQL

  User->>SPA: Open /w/workspaceId/c/channelId
  SPA->>Sec: GET /api/chat/workspaces/{id}/recent Cookie
  Sec->>RLSF: userId from session
  RLSF->>RLSF: RlsContext.setCurrentUserId
  RLSF->>Guard: proceed
  Guard->>Chat: RLS present
  Chat->>Chat: requireVerifiedUser
  Chat->>Svc: getRecentChats(userId, workspaceId)
  Svc->>Int: @Transactional
  Int->>DB: SET LOCAL app.current_user_id = userId
  Svc->>DB: workspace_members for user+workspace
  alt not a member
    Svc-->>SPA: 403 ACCESS_DENIED
  else member
    Svc->>DB: channels user is member of in workspace
    DB-->>Svc: Channel rows
    Svc-->>SPA: 200 { channels: [ ChannelResponse ] }
  end
  RLSF->>RLSF: RlsContext.clear
```

Open: `GET /api/chat/channels/{channelId}` (SPA). Create named: `POST /api/chat/group`. DMs: `POST /api/chat/dm`. API also has `GET|POST /api/workspaces/{id}/channels` and public auto-join `GET /api/channels/{id}`.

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
    Proc->>DB: load message (processor as DB owner; RLS bypass Open risk)
    Proc->>WS: NEW_MESSAGE
    Note over WS: Open risk: /ws/** permitAll, no subscribe ACL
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
    Note over DB: Open risk: postgres owner bypasses RLS
    DB-->>Svc: page
    Svc-->>SPA: 200 { messages, hasMore }
  end
```

Java checks (plus auto-join) are the reliable control until FORCE RLS and a non-owner runtime role land.
