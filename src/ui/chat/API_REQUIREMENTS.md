# API Requirements for Chat Application

This document lists all the APIs needed to implement the chat functionality.

## Current APIs (Already Implemented)

### 1. User Authentication

- `POST /api/user/signup` - User registration
- `POST /api/user/login` - User login
- `GET /api/user/me` - Get current user info with organization details

### 2. Organization Management

- `POST /api/organization` - Create organization

  ```json
  {
    "name": "string",
    "orgType": "IT"
  }
  ```

## Required APIs for Chat Functionality

### 1. User Management

#### Get Organization Users

- **Endpoint**: `GET /api/organization/users`
- **Description**: Get list of all users in the organization
- **Response**:

```json
{
  "users": [
    {
      "id": 1,
      "firstName": "string",
      "lastName": "string",
      "email": "string",
      "avatar": "string (optional)",
      "isOnline": boolean,
      "lastSeen": "ISO timestamp",
      "role": "SUPER_ADMIN" | "ADMIN" | "MEMBER"
    }
  ]
}
```

#### Get User Profile

- **Endpoint**: `GET /api/user/{userId}`
- **Description**: Get specific user profile information
- **Response**:

```json
{
  "id": 1,
  "firstName": "string",
  "lastName": "string",
  "email": "string",
  "avatar": "string (optional)",
  "isOnline": boolean,
  "lastSeen": "ISO timestamp"
}
```

### 2. Chat/Messaging APIs

#### Get Chat Conversations List

- **Endpoint**: `GET /api/chat/conversations`
- **Description**: Get list of all conversations with last message preview
- **Query Parameters**:
  - `page` (optional): Page number for pagination
  - `size` (optional): Page size
- **Response**:

```json
{
  "conversations": [
    {
      "id": 1,
      "userId": 2,
      "userName": "John Doe",
      "userEmail": "john@example.com",
      "lastMessage": "string",
      "lastMessageTime": "ISO timestamp",
      "unreadCount": 0,
      "isOnline": boolean
    }
  ],
  "total": 10,
  "page": 0,
  "size": 20
}
```

#### Get Messages for a Conversation

- **Endpoint**: `GET /api/chat/conversations/{userId}/messages`
- **Description**: Get all messages in a conversation with a specific user
- **Query Parameters**:
  - `page` (optional): Page number for pagination
  - `size` (optional): Page size (default: 50)
  - `before` (optional): Get messages before this timestamp
- **Response**:

```json
{
  "messages": [
    {
      "id": 1,
      "senderId": 2,
      "receiverId": 1,
      "message": "string",
      "timestamp": "ISO timestamp",
      "isRead": boolean,
      "messageType": "TEXT" | "IMAGE" | "FILE"
    }
  ],
  "total": 50,
  "page": 0,
  "size": 50
}
```

#### Send Message

- **Endpoint**: `POST /api/chat/messages`
- **Description**: Send a message to a user
- **Request Body**:

```json
{
  "receiverId": 2,
  "message": "string",
  "messageType": "TEXT" | "IMAGE" | "FILE",
  "attachmentUrl": "string (optional)"
}
```

- **Response**:

```json
{
  "id": 1,
  "senderId": 1,
  "receiverId": 2,
  "message": "string",
  "timestamp": "ISO timestamp",
  "isRead": false,
  "messageType": "TEXT"
}
```

#### Mark Messages as Read

- **Endpoint**: `PUT /api/chat/conversations/{userId}/read`
- **Description**: Mark all messages from a user as read
- **Response**:

```json
{
  "success": true,
  "readCount": 5
}
```

#### Delete Message

- **Endpoint**: `DELETE /api/chat/messages/{messageId}`
- **Description**: Delete a specific message
- **Response**:

```json
{
  "success": true
}
```

### 3. Real-time Communication (WebSocket/SSE)

#### WebSocket Connection

- **Endpoint**: `WS /api/chat/ws` or `WSS /api/chat/ws`
- **Description**: WebSocket connection for real-time messaging
- **Authentication**: Bearer token in connection header
- **Events**:
  - `message` - New message received
  - `typing` - User is typing
  - `online` - User came online
  - `offline` - User went offline
  - `read` - Message was read

#### Message Event Format

```json
{
  "type": "message",
  "data": {
    "id": 1,
    "senderId": 2,
    "receiverId": 1,
    "message": "string",
    "timestamp": "ISO timestamp",
    "messageType": "TEXT"
  }
}
```

#### Typing Event Format

```json
{
  "type": "typing",
  "data": {
    "userId": 2,
    "isTyping": true
  }
}
```

### 4. Presence/Online Status

#### Update Online Status

- **Endpoint**: `PUT /api/user/presence`
- **Description**: Update user's online/offline status
- **Request Body**:

```json
{
  "isOnline": true,
  "lastSeen": "ISO timestamp (optional)"
}
```

#### Get Online Users

- **Endpoint**: `GET /api/organization/users/online`
- **Description**: Get list of currently online users in organization
- **Response**:

```json
{
  "onlineUsers": [1, 2, 3],
  "total": 3
}
```

### 5. File/Media Upload (Optional)

#### Upload File/Image

- **Endpoint**: `POST /api/chat/upload`
- **Description**: Upload file or image for chat
- **Request**: Multipart form data
  - `file`: File to upload
  - `conversationId`: Optional conversation ID
- **Response**:

```json
{
  "url": "https://example.com/files/abc123.jpg",
  "fileName": "image.jpg",
  "fileSize": 1024,
  "mimeType": "image/jpeg"
}
```

## Implementation Priority

### Phase 1 (Essential)

1. ✅ `GET /api/user/me` - Already implemented
2. `GET /api/organization/users` - Get users list for sidebar
3. `GET /api/chat/conversations/{userId}/messages` - Get messages
4. `POST /api/chat/messages` - Send message

### Phase 2 (Important)

5. `GET /api/chat/conversations` - Get conversations list
6. `PUT /api/chat/conversations/{userId}/read` - Mark as read
7. WebSocket connection for real-time updates

### Phase 3 (Enhancement)

8. `PUT /api/user/presence` - Online status
9. `GET /api/organization/users/online` - Online users
10. Typing indicators via WebSocket
11. File upload support

## Notes

- All endpoints should require authentication (Bearer token)
- All timestamps should be in ISO 8601 format
- Pagination should follow standard page/size pattern
- Error responses should follow consistent format:

  ```json
  {
    "error": "Error message",
    "code": "ERROR_CODE",
    "status": 400
  }
  ```
