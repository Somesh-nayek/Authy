# Deployment Guide for Authy

This guide walks you through deploying the Authy authentication microservice to production.

## Prerequisites

- ✅ Project code is complete
- ✅ Dockerfile is configured
- ✅ GitHub Actions workflow exists (`.github/workflows/deploy-azure-vm.yml`)
- ✅ PostgreSQL database available (local or cloud)

---

## Deployment Steps

### Step 1: Prepare Your Environment

#### 1.1 Create `.env` file (if not exists)

Create a `.env` file in the project root with the following variables:

```env
DATABASE_URL="postgresql://user:password@host:5432/authy?schema=public"
JWT_ISSUER="authy"
JWT_AUDIENCE="authy-services"
JWT_EXPIRES_IN="1h"
PORT=3000
KEY_ROTATION_INTERVAL=30
```

**Important:** 
- Replace `DATABASE_URL` with your actual PostgreSQL connection string
- For production, use strong credentials
- Never commit `.env` to version control (already in `.gitignore`)

---

### Step 2: Test Locally with Docker

Before deploying, test the Docker build locally:

```bash
# Build the Docker image
docker build -t authy-service .

# Run the container locally (test)
docker run --rm -p 3000:3000 --env-file .env authy-service
```

Verify:
- Service starts on `http://localhost:3000`
- Health check works: `GET http://localhost:3000/health`
- Database connection is successful

---

### Step 3: Set Up Azure VM

#### 3.1 Create Azure VM

1. Create a new Azure VM (Ubuntu 20.04+ or similar)
2. Ensure SSH access is configured
3. Note the public IP or DNS name

#### 3.2 Install Docker on Azure VM

SSH into your VM and run:

```bash
# Update system
sudo apt-get update

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Add your user to docker group (optional, to run without sudo)
sudo usermod -aG docker $USER

# Install Docker Compose (optional, for future use)
sudo apt-get install docker-compose -y
```

#### 3.3 Create Environment File on VM

```bash
# Create directory for authy
sudo mkdir -p /opt/authy

# Create .env file
sudo nano /opt/authy/.env
```

Paste your production environment variables (same format as local `.env` but with production values):

```env
DATABASE_URL="postgresql://prod_user:prod_password@prod_host:5432/authy?schema=public"
JWT_ISSUER="authy"
JWT_AUDIENCE="authy-services"
JWT_EXPIRES_IN="1h"
PORT=3000
KEY_ROTATION_INTERVAL=30
```

**Important:** 
- Use production database credentials
- Ensure database is accessible from the VM
- Set appropriate file permissions: `sudo chmod 600 /opt/authy/.env`

---

### Step 4: Configure GitHub Secrets

Go to your GitHub repository → **Settings** → **Secrets and variables** → **Actions**

Add the following secrets:

#### 4.1 GHCR Secrets (GitHub Container Registry)

1. **`GHCR_USERNAME`**
   - Value: Your GitHub username
   - Example: `your-username`

2. **`GHCR_TOKEN`**
   - Value: GitHub Personal Access Token
   - How to create:
     1. Go to GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
     2. Generate new token
     3. Select scopes: `write:packages`, `read:packages`, `delete:packages`
     4. Copy the token and save it as `GHCR_TOKEN`

#### 4.2 Azure VM Secrets

3. **`AZURE_VM_HOST`**
   - Value: Public IP address or DNS name of your Azure VM
   - Example: `20.123.45.67` or `authy-vm.eastus.cloudapp.azure.com`

4. **`AZURE_VM_USERNAME`**
   - Value: SSH username for the VM
   - Example: `azureuser` or `ubuntu`

5. **`AZURE_VM_SSH_KEY`**
   - Value: Private SSH key (PEM format) for authentication
   - How to get:
     - If you used password auth, generate a new SSH key pair
     - Copy the **private key** content (entire content including `-----BEGIN RSA PRIVATE KEY-----` and `-----END RSA PRIVATE KEY-----`)
     - Paste as the secret value

---

### Step 5: Set Up Database

#### 5.1 Create Production Database

Ensure your PostgreSQL database is:
- ✅ Created and accessible
- ✅ Has the correct schema (Prisma migrations will run on first start)
- ✅ Accessible from Azure VM (check firewall rules)

#### 5.2 Run Migrations (Optional - can be done manually)

You can run migrations manually on the VM or let the app handle it:

```bash
# On VM, if you want to run migrations manually
docker run --rm --env-file /opt/authy/.env \
  -v $(pwd):/app \
  authy-service \
  npx prisma migrate deploy
```

---

### Step 6: Deploy via GitHub Actions

#### 6.1 Push to Main Branch

Once all secrets are configured:

```bash
# Ensure you're on main branch
git checkout main

# Push your code
git push origin main
```

#### 6.2 Monitor Deployment

1. Go to GitHub → **Actions** tab
2. Watch the workflow run:
   - `build-and-push` job: Builds and pushes Docker image to GHCR
   - `deploy` job: SSHs to VM and deploys the container

#### 6.3 Verify Deployment

After successful deployment:

```bash
# SSH into your VM
ssh username@your-vm-ip

# Check if container is running
docker ps

# Check logs
docker logs authy

# Test health endpoint
curl http://localhost:3000/health
```

---

### Step 7: Configure Firewall & Networking

#### 7.1 Azure Network Security Group

Ensure port 3000 is open (or use a reverse proxy):

1. Go to Azure Portal → Your VM → Networking
2. Add inbound rule:
   - Port: `3000` (or `80`/`443` if using reverse proxy)
   - Protocol: TCP
   - Source: Appropriate IP ranges

#### 7.2 (Recommended) Set Up Reverse Proxy with Nginx

For production, use Nginx as a reverse proxy:

```bash
# Install Nginx on VM
sudo apt-get install nginx -y

# Create Nginx config
sudo nano /etc/nginx/sites-available/authy
```

Add configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com;  # or VM IP

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable and restart:

```bash
sudo ln -s /etc/nginx/sites-available/authy /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## Post-Deployment Checklist

- [ ] Service is accessible at the configured endpoint
- [ ] Health check returns `200 OK`
- [ ] Database connection is working
- [ ] Can register a new user via `POST /user/register`
- [ ] Can login and receive JWT token via `POST /user/login`
- [ ] JWKS endpoint is accessible: `GET /.well-known/jwks.json`
- [ ] Container restarts automatically on VM reboot (`--restart always` is set)
- [ ] Logs are being monitored
- [ ] Firewall rules are configured correctly

---

## Troubleshooting

### Container won't start

```bash
# Check logs
docker logs authy

# Common issues:
# - Database connection error → Check DATABASE_URL in /opt/authy/.env
# - Port already in use → Check if another service is using port 3000
```

### Database connection fails

- Verify `DATABASE_URL` is correct
- Check PostgreSQL firewall allows connections from VM IP
- Ensure database exists and user has proper permissions

### GitHub Actions deployment fails

- Verify all secrets are set correctly
- Check SSH key format (should be PEM format)
- Ensure VM is accessible from internet
- Check GitHub Actions logs for specific error messages

### Image pull fails on VM

```bash
# Manually login to GHCR on VM
echo "YOUR_GHCR_TOKEN" | docker login ghcr.io -u "YOUR_USERNAME" --password-stdin

# Try pulling manually
docker pull ghcr.io/your-username/authy:latest
```

---

## Manual Deployment (Alternative)

If you prefer to deploy manually without GitHub Actions:

```bash
# On your local machine
docker build -t authy-service .
docker tag authy-service ghcr.io/your-username/authy:latest
docker push ghcr.io/your-username/authy:latest

# On Azure VM
docker login ghcr.io -u your-username -p your-token
docker pull ghcr.io/your-username/authy:latest
docker stop authy || true
docker rm authy || true
docker run -d \
  --name authy \
  --restart always \
  --env-file /opt/authy/.env \
  -p 3000:3000 \
  ghcr.io/your-username/authy:latest
```

---

## Next Steps (Production Enhancements)

1. **HTTPS/SSL**: Set up SSL certificate (Let's Encrypt) with Nginx
2. **Monitoring**: Add logging and monitoring (e.g., Application Insights, Datadog)
3. **Backup**: Set up database backups
4. **Key Rotation**: Implement scheduled key rotation (cron job or Azure Functions)
5. **Load Balancing**: If scaling, set up load balancer
6. **CI/CD**: Already configured! 🎉

---

## Support

If you encounter issues:
1. Check application logs: `docker logs authy`
2. Check GitHub Actions logs
3. Verify all environment variables are set correctly
4. Ensure database is accessible and migrations have run

