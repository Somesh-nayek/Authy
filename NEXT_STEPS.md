# Next Steps for Authy Deployment

## ✅ Completed Setup

- ✅ Prisma moved to standard `prisma/` directory
- ✅ Database client moved to `src/lib/prisma.ts`
- ✅ Dockerfile configured for production
- ✅ GitHub Actions workflow ready
- ✅ Standard Prisma scripts added
- ✅ Project structure cleaned up

---

## 🧪 Step 1: Local Testing

### 1.1 Verify Prisma Setup

```bash
# Validate Prisma schema
npm run prisma:validate

# Generate Prisma Client
npm run prisma:generate

# Check database connection (ensure PostgreSQL is running)
# Update .env with your DATABASE_URL if needed
```

### 1.2 Run Database Migrations

```bash
# Apply migrations to your database
npm run prisma:migrate

# Or if migrations already exist, use:
npx prisma migrate deploy
```

### 1.3 Test Locally

```bash
# Start development server
npm run dev

# Test endpoints:
# - GET http://localhost:3000/health
# - POST http://localhost:3000/user/register
# - POST http://localhost:3000/user/login
# - GET http://localhost:3000/.well-known/jwks.json
```

---

## 🐳 Step 2: Docker Testing

### 2.1 Build Docker Image

```bash
docker build -t authy .
```

### 2.2 Test Docker Container Locally

```bash
# Run container with your .env file
docker run --rm -p 3000:3000 --env-file .env authy

# In another terminal, test:
curl http://localhost:3000/health
```

### 2.3 Verify Prisma Client Works in Docker

```bash
# Check if Prisma binaries are included
docker run --rm --entrypoint sh authy -c "ls -la node_modules/.prisma/client"
```

---

## 🚀 Step 3: Deployment Preparation

### 3.1 Set Up Production Database

- [ ] Create production PostgreSQL database
- [ ] Get production `DATABASE_URL`
- [ ] Test connection from your deployment environment
- [ ] Run migrations on production database:
  ```bash
  DATABASE_URL="your-production-url" npx prisma migrate deploy
  ```

### 3.2 Configure GitHub Secrets (for Azure VM deployment)

Go to: **GitHub Repository → Settings → Secrets and variables → Actions**

Add these secrets:

- [ ] **`GHCR_USERNAME`** - Your GitHub username
- [ ] **`GHCR_TOKEN`** - GitHub Personal Access Token with `write:packages` and `read:packages` permissions
- [ ] **`AZURE_VM_HOST`** - Public IP or DNS of your Azure VM
- [ ] **`AZURE_VM_USERNAME`** - SSH username (e.g., `azureuser`)
- [ ] **`AZURE_VM_SSH_KEY`** - Private SSH key (PEM format) for the VM

### 3.3 Set Up Azure VM

- [ ] Create Azure VM (Ubuntu 20.04+ recommended)
- [ ] Install Docker on VM:
  ```bash
  curl -fsSL https://get.docker.com -o get-docker.sh
  sudo sh get-docker.sh
  ```
- [ ] Create `/opt/authy/.env` file on VM with production values:
  ```bash
  sudo mkdir -p /opt/authy
  sudo nano /opt/authy/.env
  ```
  
  Add:
  ```env
  DATABASE_URL=postgresql://user:password@host:5432/authy?schema=public
  JWT_ISSUER=authy
  JWT_AUDIENCE=authy-services
  JWT_EXPIRES_IN=1h
  PORT=3000
  KEY_ROTATION_INTERVAL=30
  ```
  
- [ ] Set proper permissions:
  ```bash
  sudo chmod 600 /opt/authy/.env
  ```

### 3.4 Configure Network Security

- [ ] Open port 3000 in Azure Network Security Group (or use reverse proxy)
- [ ] (Recommended) Set up Nginx reverse proxy for HTTPS
- [ ] Configure firewall rules

---

## 📦 Step 4: Deploy

### 4.1 Manual Deployment (Test First)

```bash
# Build and tag image
docker build -t ghcr.io/YOUR_USERNAME/authy:latest .

# Login to GHCR
echo "YOUR_GHCR_TOKEN" | docker login ghcr.io -u YOUR_USERNAME --password-stdin

# Push image
docker push ghcr.io/YOUR_USERNAME/authy:latest

# On Azure VM:
docker login ghcr.io -u YOUR_USERNAME -p YOUR_TOKEN
docker pull ghcr.io/YOUR_USERNAME/authy:latest
docker run -d \
  --name authy \
  --restart always \
  --env-file /opt/authy/.env \
  -p 3000:3000 \
  ghcr.io/YOUR_USERNAME/authy:latest
```

### 4.2 Automated Deployment (GitHub Actions)

- [ ] Ensure all GitHub secrets are configured
- [ ] Push to `main` branch:
  ```bash
  git add .
  git commit -m "Ready for deployment"
  git push origin main
  ```
- [ ] Monitor GitHub Actions workflow
- [ ] Verify deployment on Azure VM

---

## ✅ Step 5: Post-Deployment Verification

### 5.1 Health Check

```bash
# From your local machine or VM
curl http://YOUR_VM_IP:3000/health
```

Expected response:
```json
{
  "status": "ok",
  "message": "Server is running",
  "timestamp": "2024-..."
}
```

### 5.2 Test Authentication Flow

```bash
# 1. Register a user
curl -X POST http://YOUR_VM_IP:3000/user/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test1234"}'

# 2. Login
curl -X POST http://YOUR_VM_IP:3000/user/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test1234"}'

# 3. Get JWKS
curl http://YOUR_VM_IP:3000/.well-known/jwks.json
```

### 5.3 Monitor Logs

```bash
# On Azure VM
docker logs authy
docker logs -f authy  # Follow logs
```

---

## 🔒 Step 6: Production Hardening (Recommended)

### 6.1 Security

- [ ] Set up HTTPS/SSL (Let's Encrypt with Nginx)
- [ ] Configure CORS properly for production domains
- [ ] Review and strengthen password requirements
- [ ] Set up rate limiting
- [ ] Enable request logging

### 6.2 Monitoring & Logging

- [ ] Set up application monitoring (e.g., Application Insights, Datadog)
- [ ] Configure log aggregation
- [ ] Set up alerts for errors
- [ ] Monitor database connections

### 6.3 Backup & Recovery

- [ ] Set up automated database backups
- [ ] Document recovery procedures
- [ ] Test backup restoration

### 6.4 Performance

- [ ] Set up database connection pooling
- [ ] Configure proper key rotation schedule
- [ ] Consider adding Redis for caching (if needed)
- [ ] Load testing

---

## 📝 Step 7: Documentation

- [ ] Update API documentation
- [ ] Document environment variables
- [ ] Create runbook for common operations
- [ ] Document deployment process

---

## 🎯 Quick Start Checklist

**For immediate deployment:**

1. ✅ Test locally: `npm run dev`
2. ✅ Build Docker: `docker build -t authy .`
3. ✅ Test Docker: `docker run --rm -p 3000:3000 --env-file .env authy`
4. ✅ Set up production database
5. ✅ Configure GitHub secrets
6. ✅ Set up Azure VM with Docker
7. ✅ Create `/opt/authy/.env` on VM
8. ✅ Push to `main` branch (triggers deployment)
9. ✅ Verify deployment

---

## 🆘 Troubleshooting

### Container won't start
```bash
docker logs authy
# Check DATABASE_URL, port conflicts, etc.
```

### Prisma errors
```bash
# Regenerate Prisma Client
npm run prisma:generate

# Check database connection
npx prisma db pull
```

### Database connection issues
- Verify `DATABASE_URL` format
- Check firewall rules
- Ensure database is accessible from VM IP

---

## 📚 Useful Commands

```bash
# Prisma
npm run prisma:generate    # Generate client
npm run prisma:migrate    # Create migration
npm run prisma:studio     # Open Prisma Studio
npm run prisma:validate   # Validate schema

# Docker
docker build -t authy .
docker run --rm -p 3000:3000 --env-file .env authy
docker logs authy

# Development
npm run dev              # Start dev server
npm run build           # Build project
npm start               # Start production server
```

---

**Ready to deploy?** Follow steps 1-4 for a complete deployment! 🚀

