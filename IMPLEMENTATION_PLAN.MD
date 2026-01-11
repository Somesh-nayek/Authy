# Authy Microservice - Implementation Plan

This is a step-by-step guide to implement the authentication microservice with asymmetric key-based JWT token verification.

## Project Overview

You're building an authentication microservice that:
- Issues JWT tokens signed with RSA private keys
- Provides public keys via JWKS endpoint for other services to verify tokens
- Handles user registration and login
- Supports service onboarding
- Implements key rotation

---

## Phase 1: Database Setup with Prisma

### Step 1.1: Initialize Prisma

```bash
npx prisma init
```

This creates `prisma/schema.prisma` and adds `DATABASE_URL` to `.env`

### Step 1.2: Create Database Schema

Edit `prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id           String   @id @default(uuid())
  email        String   @unique
  passwordHash String
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}

model Service {
  id        String   @id @default(uuid())
  name      String
  serviceId String   @unique
  publicKey String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model SigningKey {
  id         String    @id @default(uuid())
  kid        String    @unique  // Key ID
  privateKey String
  publicKey  String
  algorithm  String    @default("RS256")
  isActive   Boolean   @default(true)
  createdAt  DateTime  @default(now())
  expiresAt DateTime?
}
```

### Step 1.3: Generate Prisma Client

```bash
npx prisma generate
```

### Step 1.4: Create Prisma Client Singleton

Create `src/db/client.ts`:

```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = global as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

### Step 1.5: Set up Environment Variables

Create/update `.env`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/authy?schema=public"
JWT_ISSUER="authy"
JWT_AUDIENCE="authy-services"
JWT_EXPIRES_IN="1h"
PORT=3000
KEY_ROTATION_INTERVAL=30
```

### Step 1.6: Create Environment Config

Create `src/config/env.ts`:

```typescript
import dotenv from "dotenv";
dotenv.config();

export const config = {
  database: {
    url: process.env.DATABASE_URL || "",
  },
  jwt: {
    issuer: process.env.JWT_ISSUER || "authy",
    audience: process.env.JWT_AUDIENCE || "authy-services",
    expiresIn: process.env.JWT_EXPIRES_IN || "1h",
  },
  server: {
    port: parseInt(process.env.PORT || "3000", 10),
  },
  keys: {
    rotationInterval: parseInt(process.env.KEY_ROTATION_INTERVAL || "30", 10),
  },
};
```

### Step 1.7: Run Migration

```bash
npx prisma migrate dev --name init
```

---

## Phase 2: Key Management Service

### Step 2.1: Create Key Service

Create `src/services/keyService.ts`:

**Functions to implement:**

1. **`generateKeyPair(keySize?: number)`** - Generate RSA key pair using Node.js `crypto.generateKeyPairSync()`
   - Use `modulusLength: 2048` or `4096`
   - Export as PEM format
   - Generate unique `kid` (Key ID): `key_${Date.now()}_${randomString}`

2. **`storeKeyPair(keyPair)`** - Store key in database using Prisma
   - Calculate `expiresAt` based on `KEY_ROTATION_INTERVAL`
   - Set `isActive: true`

3. **`getActiveSigningKey()`** - Get the most recent active key for signing
   - Query where `isActive: true` and `expiresAt > now()` or `expiresAt: null`
   - Order by `createdAt: desc`
   - Return first result

4. **`getPublicKeyByKid(kid)`** - Get public key by Key ID for verification
   - Use `prisma.signingKey.findUnique({ where: { kid } })`

5. **`getAllActivePublicKeys()`** - Get all active keys for JWKS endpoint
   - Similar to `getActiveSigningKey()` but return all

6. **`deactivateKey(kid)`** - Mark key as inactive
   - Update `isActive: false`

7. **`initializeKeys()`** - Ensure at least one active key exists
   - Check if active key exists
   - If not, generate and store a new one

**Key Generation Example:**

```typescript
import { generateKeyPairSync } from "crypto";

const { publicKey, privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});
```

---

## Phase 3: JWT Service

### Step 3.1: Create JWT Service

Create `src/services/jwtService.ts`:

**Functions to implement:**

1. **`signToken(payload)`** - Sign JWT with private key
   - Get active signing key using `getActiveSigningKey()`
   - Use `jsonwebtoken.sign()` with:
     - `algorithm: "RS256"`
     - `issuer: config.jwt.issuer`
     - `audience: config.jwt.audience`
     - `expiresIn: config.jwt.expiresIn`
     - `keyid: signingKey.kid` (in options)

2. **`verifyToken(token, publicKey, algorithm)`** - Verify token signature
   - Use `jsonwebtoken.verify()` with:
     - `algorithms: ["RS256"]`
     - `issuer` and `audience` validation

3. **`extractKidFromToken(token)`** - Get kid from token header
   - Use `jwt.decode(token, { complete: true })`
   - Return `header.kid`

**Token Payload Interface:**

```typescript
interface TokenPayload {
  sub: string;  // User ID
  email?: string;
  roles?: string[];
  [key: string]: any;
}
```

---

## Phase 4: JWKS Endpoint

### Step 4.1: Create JWK Converter Utility

Create `src/utils/jwkConverter.ts`:

**Function:**

- **`pemToJwk(pem, kid)`** - Convert PEM public key to JWK format
  - Use `crypto.createPublicKey(pem)`
  - Export as JWK: `publicKey.export({ format: "jwk" })`
  - Return object with: `kty: "RSA"`, `use: "sig"`, `kid`, `alg: "RS256"`, `n`, `e`

### Step 4.2: Create JWKS Route

Create `src/routes/jwksRoutes.ts`:

**Endpoint:**

- **`GET /.well-known/jwks.json`**
  - Get all active public keys
  - Convert each to JWK format
  - Return `{ keys: [...] }`

---

## Phase 5: User Authentication

### Step 5.1: Create User Service

Create `src/services/userService.ts`:

**Functions:**

1. `hashPassword(password)` - Hash with bcrypt (10 rounds)
2. `verifyPassword(password, hash)` - Verify with bcrypt
3. `createUser(email, password)` - Create user in database
4. `findUserByEmail(email)` - Find user by email
5. `findUserById(id)` - Find user by ID

### Step 5.2: Create User Controller

Create `src/controllers/userController.ts`:

**Endpoints:**

1. **`POST /user/register`**
   - Validate email and password
   - Check if user exists
   - Hash password
   - Create user
   - Return user (without password)

2. **`POST /user/login`**
   - Validate email and password
   - Find user
   - Verify password
   - Generate JWT token
   - Return token and user info

**Validation Rules (using express-validator):**

- Email: must be valid email
- Password: min 8 chars, at least one uppercase, one lowercase, one number

### Step 5.3: Update User Routes

Update `src/routes/userRoutes.ts`:
- Import controllers
- Add validation middleware
- Connect routes to controllers

---

## Phase 6: Service Onboarding

### Step 6.1: Create Service Controller

Create `src/controllers/serviceController.ts`:

**Endpoints:**

1. **`POST /services/register`**
   - Validate name and serviceId
   - Check if service exists
   - Create service
   - Return service info and JWKS URL

2. **`GET /services`**
   - List all services
   - Return array of services

### Step 6.2: Create Service Routes

Create `src/routes/serviceRoutes.ts`:
- Set up router
- Connect routes to controllers

---

## Phase 7: Token Verification Middleware

### Step 7.1: Create Auth Middleware

Create `src/middlewares/authMiddleware.ts`:

**Function:**

- **`verifyTokenMiddleware(req, res, next)`**
  1. Extract token from `Authorization: Bearer <token>` header
  2. Extract `kid` from token
  3. Get public key by `kid`
  4. Verify token
  5. Attach decoded payload to `req.user`
  6. Call `next()`

**Extend Express Request Type:**

```typescript
declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}
```

---

## Phase 8: Error Handling

### Step 8.1: Create Error Classes

Create `src/middlewares/errorHandler.ts`:

**Error Classes:**

- `AppError` - Base error class
- `ValidationError` - 400
- `AuthenticationError` - 401
- `AuthorizationError` - 403
- `NotFoundError` - 404

**Error Handler Middleware:**

- Handle Prisma errors (P2002, P2025)
- Handle JWT errors
- Return appropriate status codes and messages

---

## Phase 9: Key Rotation

### Step 9.1: Create Key Rotation Service

Create `src/services/keyRotationService.ts`:

**Functions:**

1. **`rotateKeysIfNeeded()`** - Check and rotate if needed
   - Check for expiring keys
   - Create new key if needed
   - Keep old keys active during transition

2. **`manualKeyRotation(deactivateOldKeys)`** - Manual rotation
   - Create new key
   - Optionally deactivate old keys

---

## Phase 10: Update Main Server

### Step 10.1: Update `src/index.ts`

- Import all routes
- Import error handler
- Import `initializeKeys`
- Add routes to app
- Add error handler (last middleware)
- Call `initializeKeys()` before starting server
- Use `config.server.port` for port

---

## Phase 11: Testing Checklist

### Test Each Endpoint:

- [ ] `GET /health` - Returns status
- [ ] `POST /user/register` - Creates user
- [ ] `POST /user/login` - Returns token
- [ ] `GET /.well-known/jwks.json` - Returns public keys
- [ ] `POST /services/register` - Registers service
- [ ] `GET /services` - Lists services
- [ ] Token verification middleware works

### Test Token Flow:

1. Register a user
2. Login and get token
3. Verify token using JWKS endpoint
4. Use token in Authorization header
5. Verify middleware extracts user info

---

## File Structure Reference

```
prisma/
  └── schema.prisma
src/
  ├── config/
  │   └── env.ts
  ├── db/
  │   └── client.ts
  ├── services/
  │   ├── keyService.ts
  │   ├── jwtService.ts
  │   ├── userService.ts
  │   └── keyRotationService.ts
  ├── controllers/
  │   ├── userController.ts
  │   └── serviceController.ts
  ├── middlewares/
  │   ├── authMiddleware.ts
  │   └── errorHandler.ts
  ├── routes/
  │   ├── userRoutes.ts
  │   ├── serviceRoutes.ts
  │   └── jwksRoutes.ts
  ├── utils/
  │   └── jwkConverter.ts
  └── index.ts
```

---

## Key Concepts to Remember

1. **Asymmetric Keys**: Private key signs tokens, public key verifies them
2. **Key ID (kid)**: Unique identifier for each key pair
3. **JWKS Format**: JSON Web Key Set format for public key distribution
4. **Token Claims**: `sub` (user ID), `iss` (issuer), `aud` (audience), `exp` (expiration)
5. **Key Rotation**: Multiple active keys allow smooth transition
6. **Password Security**: Always hash passwords with bcrypt before storing

---

## Useful Resources

- **Prisma Docs**: https://www.prisma.io/docs
- **JWT.io**: https://jwt.io (for token debugging)
- **Node.js Crypto**: https://nodejs.org/api/crypto.html
- **JWKS Spec**: https://tools.ietf.org/html/rfc7517

---

## Common Issues & Solutions

1. **Prisma Client not found**: Run `npx prisma generate`
2. **Database connection error**: Check `DATABASE_URL` in `.env`
3. **Token verification fails**: Ensure `kid` matches and key is active
4. **Password hash error**: Ensure bcrypt is installed correctly
5. **JWKS format error**: Check PEM to JWK conversion

---

Good luck with your implementation! 🚀
