# Refresh Token Concept & Implementation Guide

## 📚 What are Refresh Tokens?

Refresh tokens are long-lived credentials used to obtain new access tokens without requiring the user to re-authenticate. They work in tandem with short-lived access tokens to provide both security and user convenience.

## 🔑 Key Concepts

### Access Token vs Refresh Token

| Aspect | Access Token | Refresh Token |
|--------|-------------|---------------|
| **Lifespan** | Short (15-30 minutes) | Long (7-30 days, or until revoked) |
| **Purpose** | Authenticate API requests | Obtain new access tokens |
| **Storage** | Memory (client-side) | Secure storage (httpOnly cookie or secure storage) |
| **Exposure** | Sent with every request | Only sent to refresh endpoint |
| **Revocation** | Auto-expires quickly | Must be explicitly revoked |

### Why Use Refresh Tokens?

1. **Security**: If an access token is compromised, it expires quickly
2. **User Experience**: Users don't need to re-login frequently
3. **Revocation**: Can invalidate refresh tokens to force re-authentication
4. **Rotation**: Can implement token rotation for enhanced security

## 🏗️ Architecture Flow

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │ 1. Login (email + password)
       ▼
┌─────────────────┐
│  Auth Service   │
└──────┬──────────┘
       │ 2. Validate credentials
       ▼
┌─────────────────┐
│  Generate Both  │
│  - Access Token │ (15-30 min)
│  - Refresh Token│ (7-30 days)
└──────┬──────────┘
       │ 3. Return both tokens
       ▼
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       ├─► 4. Use Access Token for API calls
       │
       │ 5. Access Token expires
       │
       ▼
┌─────────────────┐
│  Refresh Token  │
│     Endpoint    │
└──────┬──────────┘
       │ 6. Validate Refresh Token
       ▼
┌─────────────────┐
│  Generate New   │
│  Access Token   │
└──────┬──────────┘
       │ 7. Return new Access Token
       ▼
┌─────────────┐
│   Client    │
└─────────────┘
```

## 🔐 Security Best Practices

### 1. **Token Storage**
- **Access Token**: Store in memory (JavaScript variable) or sessionStorage
- **Refresh Token**: Store in httpOnly cookie (preferred) or secure storage

### 2. **Token Rotation** (Recommended)
- When refreshing, issue a NEW refresh token
- Invalidate the old refresh token
- Prevents token reuse if stolen

### 3. **Token Revocation**
- Store refresh tokens in database
- Mark as revoked when user logs out
- Check revocation status on each refresh

### 4. **Separate Secrets** (Optional but Recommended)
- Use different secrets for access and refresh tokens
- Allows independent rotation of secrets

## 💾 Storage Options

### Option 1: Database Storage (Recommended for Production)
```sql
CREATE TABLE refresh_tokens (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token VARCHAR(500) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    revoked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

**Pros:**
- Can revoke tokens
- Can track all active sessions
- Can implement token rotation
- Can add metadata (IP, device, etc.)

**Cons:**
- Database overhead
- Requires cleanup of expired tokens

### Option 2: Stateless (JWT Only)
- Store all info in the refresh token JWT itself
- No database lookup needed

**Pros:**
- No database overhead
- Stateless and scalable

**Cons:**
- Cannot revoke until expiration
- Harder to track active sessions

## 🔄 Implementation Strategy

### Step 1: Generate Refresh Token
- Longer expiration (7-30 days)
- Include user identifier
- Optionally include token version for rotation

### Step 2: Store Refresh Token
- Database: Store hash of token
- Include expiration timestamp
- Track revocation status

### Step 3: Refresh Endpoint
- Validate refresh token
- Check if revoked
- Check if expired
- Generate new access token
- Optionally rotate refresh token

### Step 4: Revocation
- On logout: Mark refresh token as revoked
- On password change: Revoke all refresh tokens
- On suspicious activity: Revoke all tokens

## 📝 Implementation Example

### Token Generation
```java
// Access Token: 30 minutes
String accessToken = generateToken(email, 30 * 60 * 1000);

// Refresh Token: 7 days
String refreshToken = generateToken(email, 7 * 24 * 60 * 60 * 1000);
```

### Token Validation
```java
// Access Token: Used for API authentication
// Refresh Token: Only validated at refresh endpoint
```

### Refresh Flow
```java
1. Client sends refresh token to /api/auth/refresh
2. Server validates refresh token
3. Server checks if token is revoked
4. Server generates new access token
5. Server optionally generates new refresh token (rotation)
6. Server returns new tokens
```

## 🎯 Recommended Configuration

```yaml
auth:
  token:
    secret: ${JWT_SECRET}
    access-token-expiration: 1800000  # 30 minutes (milliseconds)
    refresh-token-expiration: 604800000  # 7 days (milliseconds)
  refresh-token:
    rotation-enabled: true  # Issue new refresh token on each refresh
    revocation-check: true  # Check database for revocation
```

## 🚨 Security Considerations

1. **HTTPS Only**: Always use HTTPS in production
2. **Token Hashing**: Store hashed refresh tokens in database
3. **Rate Limiting**: Limit refresh endpoint requests
4. **Token Binding**: Optionally bind tokens to IP/device
5. **Audit Logging**: Log all token refresh attempts
6. **Cleanup Job**: Periodically delete expired tokens

## 📊 Token Lifecycle

```
┌──────────────┐
│   Login      │
└──────┬───────┘
       │
       ├─► Generate Access Token (30 min)
       └─► Generate Refresh Token (7 days)
            │
            ├─► Store in DB (if using DB storage)
            │
            └─► Return to Client
                 │
                 ├─► Access Token expires
                 │
                 └─► Client uses Refresh Token
                      │
                      ├─► Validate Refresh Token
                      │
                      ├─► Check revocation
                      │
                      └─► Generate New Access Token
                           │
                           └─► (Optional) Rotate Refresh Token
```

## 🔍 Token Rotation Example

**Without Rotation:**
- Same refresh token used multiple times
- If stolen, can be reused until expiration

**With Rotation:**
- Each refresh generates a new refresh token
- Old refresh token is invalidated
- If stolen, can only be used once

## 🛡️ Preventing Refresh Token Misuse

### The Problem
**Question:** "Couldn't a user always use the refresh token instead of the access token?"

**Answer:** Yes, they could try, but you MUST prevent this!

### The Solution: Token Type Claim

Add a `tokenType` claim to distinguish tokens:

```java
// Access Token
claims.put("tokenType", "access");

// Refresh Token  
claims.put("tokenType", "refresh");
```

### Implementation

1. **JwtAuthFilter** - Only accepts ACCESS tokens:
```java
// ❌ WRONG: Accepts any valid token
if (jwtService.validateToken(token, userDetails)) { ... }

// ✅ CORRECT: Only accepts access tokens
if (jwtService.validateAccessToken(token, userDetails)) { ... }
```

2. **Refresh Endpoint** - Only accepts REFRESH tokens:
```java
// Only validate refresh tokens at refresh endpoint
if (jwtService.validateRefreshToken(refreshToken)) { ... }
```

### Security Flow

```
┌─────────────────┐
│  API Request    │
│  (with token)   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  JwtAuthFilter  │
└────────┬────────┘
         │
         ├─► Check: Is token valid?
         ├─► Check: Is tokenType = "access"?
         │
         ├─► ✅ Access Token → Allow
         └─► ❌ Refresh Token → REJECT (401)
         
┌─────────────────┐
│ Refresh Request │
│ (with token)    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Refresh Endpoint│
└────────┬────────┘
         │
         ├─► Check: Is token valid?
         ├─► Check: Is tokenType = "refresh"?
         │
         ├─► ✅ Refresh Token → Allow
         └─► ❌ Access Token → REJECT (401)
```

### Why This Matters

- **Access tokens** are sent with every API request → Higher exposure risk
- **Refresh tokens** are only sent to refresh endpoint → Lower exposure risk
- If refresh token is stolen, attacker can only get new access tokens (not access APIs directly)
- If access token is stolen, it expires quickly (30 min vs 7 days)

## 📌 Next Steps for Your Implementation

1. ✅ Complete `getTokens()` method in `JwtService`
2. ✅ Add refresh token generation method
3. ✅ Create refresh token entity/repository (if using DB)
4. ✅ Create `/api/auth/refresh` endpoint
5. ✅ Add refresh token validation logic
6. ✅ Implement token revocation on logout
7. ✅ Add cleanup job for expired tokens

