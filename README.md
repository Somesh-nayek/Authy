# Authy – JWT Authentication Microservice

A production-ready authentication microservice that provides user registration, login, and JWT token issuance with RSA key signing. Designed to serve as a centralized authentication authority for microservices architectures.

## ✨ Features

- 🔐 **User Management**: Registration and login with bcrypt-hashed passwords
- 🎫 **JWT Token Issuance**: RS256-signed tokens with RSA key pairs
- 🔑 **JWKS Endpoint**: Exposes public keys for token verification
- 🔄 **Key Rotation**: Automatic RSA key expiration and rotation support
- 🏢 **Service Onboarding**: Client service registration and management
- ✅ **Health Checks**: Readiness and liveness endpoints for orchestration
- 🐳 **Docker Ready**: Docker Compose setup for easy deployment
- 📦 **TypeScript**: Fully typed with ESM module support

## 📋 Table of Contents

- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
  - [Docker Compose (Recommended)](#docker-compose-recommended)
  - [Local Development](#local-development)
- [Configuration](#-configuration)
- [Usage](#-usage)
- [API Documentation](#-api-documentation)
- [Development](#-development)
- [Technical Details](#-technical-details)
- [Deployment](#-deployment)
- [Architecture](#-architecture)

## 🔧 Prerequisites

- **For Docker Compose** (Recommended):
  - Docker 20.10+
  - Docker Compose 2.0+

- **For Local Development**:
  - Node.js 18+ 
  - PostgreSQL 12+
  - npm 9+

> **Note:** This project uses **ESM (ECMAScript Modules)** with TypeScript. All relative imports must use `.js` extensions (e.g., `from "./config/env.js"`), even though the source files are `.ts`. This is required by TypeScript's `NodeNext` module resolution.

## 🚀 Installation

### Docker Compose (Recommended)

The easiest way to get started is using Docker Compose, which automatically sets up both PostgreSQL and the Authy service.

#### Step 1: Clone the repository

```bash
git clone <repository-url>
cd authy
```

#### Step 2: Create environment file

Create a `.env` file in the project root:

```env
# PostgreSQL Configuration
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_secure_password_here
POSTGRES_DB=authy

# Database URL (uses postgres service name as hostname)
DATABASE_URL="postgresql://postgres:your_secure_password_here@postgres:5432/authy?schema=public"

# JWT Configuration
JWT_ISSUER="authy"
JWT_AUDIENCE="authy-services"
JWT_EXPIRES_IN="1h"

# Server Configuration
PORT=3000

# Key Rotation Configuration
KEY_ROTATION_INTERVAL=30
```

> **Important:** 
> - When using Docker Compose, the `DATABASE_URL` must use `postgres` as the hostname (the service name), not `localhost`
> - The password in `DATABASE_URL` must match `POSTGRES_PASSWORD`
> - Replace `your_secure_password_here` with a strong password

#### Step 3: Start services

```bash
docker-compose up -d
```

This will:
- Start PostgreSQL 16 database with health checks
- Build and start the Authy service
- Wait for PostgreSQL to be healthy before starting Authy
- Automatically run database migrations
- Create a persistent volume for PostgreSQL data

#### Step 4: Verify installation

```bash
# View logs
docker-compose logs -f

# Check service status
docker-compose ps

# Test health endpoint
curl http://localhost:3000/health
```

The service should be available at `http://localhost:3000`.

#### Docker Compose Commands

```bash
# Start services in background
docker-compose up -d

# Start services and view logs
docker-compose up

# Rebuild and start
docker-compose up -d --build

# View logs for specific service
docker-compose logs -f authy
docker-compose logs -f postgres

# Stop services
docker-compose stop

# Stop and remove containers
docker-compose down

# Stop and remove containers + volumes (⚠️ deletes database data)
docker-compose down -v

# Execute commands in running container
docker-compose exec authy sh
docker-compose exec postgres psql -U postgres -d authy
```

### Local Development

If you prefer to run Authy without Docker, follow these steps:

#### Step 1: Prerequisites

Ensure PostgreSQL is installed and running on your machine.

#### Step 2: Clone and install

```bash
git clone <repository-url>
cd authy
npm install
```

#### Step 3: Configure environment

Create a `.env` file:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/authy?schema=public"
JWT_ISSUER="authy"
JWT_AUDIENCE="authy-services"
JWT_EXPIRES_IN="1h"
PORT=3000
KEY_ROTATION_INTERVAL=30
```

#### Step 4: Setup database

```bash
# Generate Prisma Client
npx prisma generate

# Run database migrations
npx prisma migrate dev --name init
```

#### Step 5: Run the application

**Development mode** (with hot reload):
```bash
npm run dev
```

**Production mode**:
```bash
# Build the project
npm run build

# Start the server
npm start
```

The service will start on `http://localhost:3000`.

## ⚙️ Configuration

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Yes | - |
| `JWT_ISSUER` | JWT issuer claim | No | `authy` |
| `JWT_AUDIENCE` | JWT audience claim | No | `authy-services` |
| `JWT_EXPIRES_IN` | JWT expiration time | No | `1h` |
| `PORT` | Server port | No | `3000` |
| `KEY_ROTATION_INTERVAL` | Key rotation interval in days | No | `30` |
| `POSTGRES_USER` | PostgreSQL username (Docker Compose only) | No | `postgres` |
| `POSTGRES_PASSWORD` | PostgreSQL password (Docker Compose only) | Yes* | - |
| `POSTGRES_DB` | PostgreSQL database name (Docker Compose only) | No | `authy` |

*Required when using Docker Compose

## 💻 Usage

### Basic Example

Register a new user:

```bash
curl -X POST http://localhost:3000/user/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!"
  }'
```

Login:

```bash
curl -X POST http://localhost:3000/user/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!"
  }'
```

Response:
```json
{
  "token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "clx...",
    "email": "user@example.com"
  }
}
```

Use the token in subsequent requests:

```bash
curl -X GET http://your-api.example.com/protected-route \
  -H "Authorization: Bearer eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."
```

## 📚 API Documentation

### Authentication Endpoints

#### Register User

```http
POST /user/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Password Requirements:**
- Minimum 8 characters
- At least one lowercase letter
- At least one uppercase letter
- At least one number

**Response:**
- `201 Created`: User created successfully
- `400 Bad Request`: Validation errors or user already exists

#### Login

```http
POST /user/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "clx123...",
    "email": "user@example.com"
  }
}
```

- `200 OK`: Login successful
- `401 Unauthorized`: Invalid credentials

### JWKS Endpoint

#### Get Public Keys

```http
GET /.well-known/jwks.json
```

**Response:**
```json
{
  "keys": [
    {
      "kty": "RSA",
      "use": "sig",
      "kid": "key_1234567890_abc123",
      "alg": "RS256",
      "n": "...",
      "e": "AQAB"
    }
  ]
}
```

Use this endpoint to verify JWT tokens issued by Authy. This endpoint follows the [JWKS specification](https://tools.ietf.org/html/rfc7517).

### Service Management Endpoints

#### Register Service

```http
POST /services/register
Content-Type: application/json

{
  "name": "My Service",
  "serviceId": "my-service-001",
  "publicKey": "optional-public-key"
}
```

#### List Services

```http
GET /services
```

### Health Check Endpoints

#### Health Check

```http
GET /health
```

**Response:**
```json
{
  "status": "ok",
  "message": "Server is running",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### Readiness Check

```http
GET /ready
```

**Response:**
- `200 OK`: Service is ready
- `503 Service Unavailable`: Service is not ready (still initializing)

Useful for Kubernetes liveness and readiness probes.

## 🔨 Development

### Project Structure

```
authy/
├── src/
│   ├── config/          # Configuration files
│   ├── controllers/     # Route controllers
│   ├── lib/            # Library utilities
│   ├── middlewares/    # Express middlewares
│   ├── routes/         # API routes
│   ├── services/       # Business logic
│   └── utils/          # Utility functions
├── prisma/             # Prisma schema and migrations
├── dist/               # Compiled JavaScript (generated)
├── docker-compose.yaml # Docker Compose configuration
├── Dockerfile          # Docker image definition
└── package.json
```

### Available Scripts

```bash
# Development
npm run dev              # Start development server with hot reload

# Build
npm run build            # Compile TypeScript to JavaScript

# Production
npm start                # Build and start production server

# Database
npm run prisma:generate  # Generate Prisma Client
npm run prisma:migrate   # Run database migrations
npm run prisma:studio    # Open Prisma Studio (database GUI)
npm run prisma:format    # Format Prisma schema
npm run prisma:validate  # Validate Prisma schema
```

### Development Workflow

1. **Make code changes** in `src/`
2. **Development server** automatically reloads (using `ts-node-dev`)
3. **Run migrations** when schema changes:
   ```bash
   npx prisma migrate dev --name describe_your_change
   ```
4. **Test endpoints** using curl, Postman, or your API client

### Running Tests

```bash
# (Add test commands when tests are implemented)
npm test
```

## 🏗️ Technical Details

### Technology Stack

- **Runtime**: Node.js 20+
- **Language**: TypeScript 5.9+
- **Framework**: Express.js 4.19+
- **Database**: PostgreSQL 12+ with Prisma ORM
- **Authentication**: JWT (RS256), bcrypt for password hashing
- **Module System**: ESM (ECMAScript Modules)

### TypeScript Configuration

The project uses TypeScript with ESM support:

- **Module system**: ESM (`"type": "module"` in `package.json`)
- **Module resolution**: `NodeNext` (requires `.js` extensions in imports)
- **Target**: ES2017
- **Strict mode**: Enabled

**Important:** When adding new imports, always use `.js` extensions:

```typescript
// ✅ Correct
import { config } from "./config/env.js";
import { UserRouter } from "./routes/userRoutes.js";

// ❌ Incorrect (will cause TypeScript errors)
import { config } from "./config/env";
import { UserRouter } from "./routes/userRoutes";
```

### Dependencies

**Runtime:**
- `express` - Web framework
- `@prisma/client` & `prisma` - Database ORM
- `bcrypt` - Password hashing (10 salt rounds)
- `jsonwebtoken` - JWT signing/verification
- `express-validator` - Request validation
- `cors` - CORS middleware
- `dotenv` - Environment variable management

**Development:**
- `typescript` - TypeScript compiler
- `ts-node-dev` - Development server with hot reload
- `@types/*` - TypeScript type definitions

### Security Features

- ✅ Password hashing with bcrypt (10 salt rounds)
- ✅ RSA key pair generation for JWT signing
- ✅ Automatic key rotation support
- ✅ Request validation with express-validator
- ✅ Error handling middleware
- ✅ CORS configuration support

### Database Schema

The application uses Prisma with the following main models:

- **User**: User accounts with email and hashed passwords
- **Service**: Client services that consume Authy tokens
- **SigningKey**: RSA key pairs for JWT signing with expiration

## 🚢 Deployment

### Docker Standalone

If you prefer to run Docker containers individually:

```bash
# Build the image
docker build -t authy-service .

# Run the container
docker run --rm -p 3000:3000 \
  --env-file .env \
  authy-service
```

### Dockerfile Overview

The `Dockerfile` uses a multi-stage build:

1. **Build stage** (`node:20-slim`):
   - Installs OpenSSL (required for Prisma/PostgreSQL)
   - Installs dependencies with `npm ci`
   - Generates Prisma Client
   - Compiles TypeScript to JavaScript

2. **Runtime stage** (`node:20-alpine`):
   - Copies only production dependencies
   - Copies compiled code and Prisma files
   - Runs migrations on startup
   - Starts the application

### Production Considerations

Before deploying to production:

- ✅ **HTTPS**: Set up reverse proxy (Nginx, Traefik, or cloud load balancer) with SSL/TLS
- ✅ **Environment Variables**: Store secrets securely (use secret management services)
- ✅ **Database**: Use managed PostgreSQL service or properly configured database
- ✅ **Monitoring**: Add logging and monitoring (e.g., Prometheus, DataDog)
- ✅ **Rate Limiting**: Implement rate limiting for authentication endpoints
- ✅ **Backup**: Configure database backups
- ✅ **Key Rotation**: Set up scheduled job for automatic key rotation
- ✅ **Health Checks**: Configure liveness and readiness probes
- ✅ **Resource Limits**: Set appropriate CPU/memory limits in Docker/kubernetes

### CI/CD with GitHub Actions

This repository includes a GitHub Actions workflow for Azure VM deployment:

**Required GitHub Secrets:**
- `GHCR_USERNAME` - GitHub username
- `GHCR_TOKEN` - GitHub Personal Access Token with `write:packages` and `read:packages`
- `AZURE_VM_HOST` - Public IP or DNS of Azure VM
- `AZURE_VM_USERNAME` - SSH username
- `AZURE_VM_SSH_KEY` - Private SSH key (PEM format)

The workflow:
1. Builds Docker image on push to `main`
2. Pushes to GitHub Container Registry (GHCR)
3. SSHs into Azure VM
4. Pulls latest image
5. Restarts container with updated image

For detailed setup instructions, see `.github/workflows/deploy-azure-vm.yml`.

## 🏛️ Architecture

### Integration Pattern

Other services can integrate with Authy as follows:

1. **Accept tokens**: Services accept `Authorization: Bearer <token>` headers
2. **Fetch JWKS**: Periodically fetch public keys from `/.well-known/jwks.json`
3. **Verify tokens**: Verify RS256 signatures, issuer, and audience claims
4. **Extract claims**: Use decoded payload (`sub`, `email`, etc.) for authorization

### Example Integration (Node.js)

```typescript
import { JWKSClient } from 'jwks-rsa';
import jwt from 'jsonwebtoken';

const client = new JWKSClient({
  jwksUri: 'https://authy.example.com/.well-known/jwks.json'
});

async function verifyToken(token: string) {
  const decoded = jwt.decode(token, { complete: true });
  const kid = decoded?.header.kid;
  
  const key = await client.getSigningKey(kid);
  const publicKey = key.getPublicKey();
  
  return jwt.verify(token, publicKey, {
    algorithms: ['RS256'],
    issuer: 'authy',
    audience: 'authy-services'
  });
}
```

### Key Rotation Flow

1. **Expiration check**: System checks if active keys are nearing expiration
2. **New key generation**: Creates new RSA key pair when needed
3. **Key activation**: New key becomes active for signing
4. **Grace period**: Old keys remain valid for a period to allow token verification
5. **Deactivation**: Old keys are marked inactive after grace period

## 📝 License

[Add your license here]

## 🤝 Contributing

[Add contributing guidelines if applicable]

## 📧 Support

[Add support/contact information if applicable]

---

**Built with ❤️ for microservices architectures**
