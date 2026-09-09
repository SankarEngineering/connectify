# Entity-relationship diagram

Schema is Flyway under `src/main/resources/db/migration`. Hibernate validates; it does not migrate.

**There is no Organization table.** The tenant is `workspaces`. Product “organization” = workspace. `ErrorCode.ORGANIZATION_*` (`12000`–`12003`) is leftover naming, unused by current controllers.

**Sessions are not in PostgreSQL.** Login/verify store `userId` and `userEmail` on the servlet `HttpSession` (`JSESSIONID`). Default is in-process; there is no `SPRING_SESSION_JDBC` table.

IDs: `BIGSERIAL` sequences restart at `1000000000` on core tables.

---

## Core collaboration + auth

```mermaid
erDiagram
  users {
    bigint id PK
    varchar display_name
    varchar email UK "nullable after OAuth migration"
    varchar username UK "nullable, unique when set"
    varchar oauth_id UK
    varchar password_hash "BCrypt, EMAIL users"
    boolean email_verified
    varchar auth_provider "EMAIL or OAUTH"
    timestamptz created_at
    boolean is_online
    timestamptz last_seen
  }

  auth_tokens {
    bigint id PK
    bigint user_id FK
    varchar token "6-digit code"
    varchar token_type "EMAIL_VERIFICATION or PASSWORD_RESET"
    timestamptz expires_at
    boolean used
    timestamptz created_at
  }

  user_preferences {
    bigint id PK
    bigint user_id FK UK
    boolean dark_mode
    varchar language
    varchar timezone
    boolean notifications_enabled
    boolean email_notifications
    boolean sound_notifications
    timestamptz updated_at
  }

  workspaces {
    bigint id PK
    varchar name
    timestamptz created_at
    bigint created_by FK
  }

  workspace_members {
    bigint id PK
    bigint workspace_id FK
    bigint user_id FK
    workspace_role role "OWNER ADMIN MEMBER VIEWER"
    timestamptz joined_at
  }

  channels {
    bigint id PK
    bigint workspace_id FK
    varchar name "unique per workspace"
    channel_type type "DM GROUP CHANNEL ANNOUNCEMENT"
    boolean is_private "false = public named; DM/GROUP stored true"
    timestamptz created_at
    bigint created_by FK
    timestamptz last_message_at
  }

  channel_members {
    bigint id PK
    bigint channel_id FK
    bigint user_id FK
    timestamptz joined_at
    timestamptz last_read_at
    workspace_role role
    int unread_count
  }

  messages {
    bigint id PK
    bigint channel_id FK
    bigint sender_id FK
    text content
    varchar idempotent_key UK "nullable unique"
    timestamptz sent_at
    message_status status "SENT DELIVERED READ"
    bigint reply_to_id FK
    tsvector search_vector
  }

  users ||--o{ auth_tokens : "user_id"
  users ||--o| user_preferences : "user_id"
  users ||--o{ workspaces : "created_by"
  users ||--o{ workspace_members : "user_id"
  workspaces ||--o{ workspace_members : "workspace_id"
  workspaces ||--o{ channels : "workspace_id"
  users ||--o{ channels : "created_by"
  channels ||--o{ channel_members : "channel_id"
  users ||--o{ channel_members : "user_id"
  channels ||--o{ messages : "channel_id"
  users ||--o{ messages : "sender_id"
  messages ||--o{ messages : "reply_to_id"
```

Unique constraints: `(workspace_id, user_id)` on `workspace_members`; `(channel_id, user_id)` on `channel_members`; `(workspace_id, name)` on `channels`; `(user_id, token_type)` on `auth_tokens`.

---

## Invites, receipts, files, queues

```mermaid
erDiagram
  users {
    bigint id PK
  }
  workspaces {
    bigint id PK
  }
  channels {
    bigint id PK
  }
  messages {
    bigint id PK
  }

  invites {
    bigint id PK
    bigint workspace_id FK
    varchar email
    bigint invited_by FK
    invite_status status "PENDING ACCEPTED REJECTED CANCELLED EXPIRED"
    timestamptz expires_at
    timestamptz created_at
  }

  invite_links {
    bigint id PK
    bigint workspace_id FK
    varchar token UK
    workspace_role role
    bigint created_by FK
    int max_uses "null = unlimited"
    int use_count
    timestamptz expires_at
    boolean is_active
    timestamptz created_at
  }

  message_read_receipts {
    bigint id PK
    bigint message_id FK
    bigint user_id FK
    timestamptz read_at
  }

  attachments {
    bigint id PK
    bigint message_id FK
    text url
    varchar file_name
    varchar storage_key
    varchar storage_type
    varchar thumbnail_storage_key
    varchar mime_type
    bigint size_bytes
    timestamptz uploaded_at
  }

  notifications {
    bigint id PK
    bigint user_id FK
    notification_type type "MESSAGE MENTION INVITE SYSTEM"
    varchar title
    text content
    bigint reference_id
    varchar reference_type
    boolean is_read
    timestamptz created_at
  }

  event_queue {
    bigint id PK
    event_queue_type event_type "MESSAGE EMAIL NOTIFICATION"
    event_queue_status status
    jsonb payload
    bigint reference_id
    varchar reference_type
    int retry_count
    int max_retries
    text error_message
    timestamptz created_at
    timestamptz processed_at
    timestamptz next_retry_at
  }

  workspaces ||--o{ invites : "workspace_id"
  users ||--o{ invites : "invited_by"
  workspaces ||--o{ invite_links : "workspace_id"
  users ||--o{ invite_links : "created_by"
  messages ||--o{ message_read_receipts : "message_id"
  users ||--o{ message_read_receipts : "user_id"
  messages ||--o{ attachments : "message_id"
  users ||--o{ notifications : "user_id"
```

**Legacy (still in the database, superseded by `event_queue`):** `email_queue`, `message_queue`. Migration `V20260208250001` copied rows and left the old tables in place.

**Storage helpers:** `file_metadata`, `file_chunks` (Postgres blob chunks). **Cache:** unlogged `user_cache`.

---

## RLS coverage

| Table | RLS |
| --- | --- |
| `workspace_members`, `channels`, `channel_members`, `messages`, `notifications`, `invite_links`, `attachments` | ENABLE + **FORCE**. Policies use `current_app_user_id()`. System workers set `app.system=true` |
| `users`, `workspaces`, `auth_tokens`, `invites`, queues, files | None — service layer only |

**Open risk:** the `postgres` superuser still bypasses FORCE RLS. The app pool must use `connectify_app`.

See [architecture.md](./architecture.md#tenancy-and-rls). Public channels still need a `channel_members` row before message RLS allows insert/select; the API auto-joins workspace members on open/send/list. Attachments inherit channel membership via `message_id`.
