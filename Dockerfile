# ──────────────── Base (build) stage ────────────────
FROM node:20-slim AS base

WORKDIR /app

# Install system deps
RUN apt-get update -y && apt-get install -y openssl

# Install deps
COPY package*.json ./
RUN npm ci

# Copy source
COPY tsconfig.json ./
COPY prisma ./prisma
COPY src ./src

# Generate Prisma Client (no DB access needed)
RUN npx prisma generate

# Build TypeScript
RUN npm run build

# ──────────────── Runtime stage ────────────────
FROM node:20-alpine AS runtime

WORKDIR /app
ENV NODE_ENV=production

# Install runtime deps
RUN apk add --no-cache openssl libc6-compat

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy build output
COPY --from=base /app/dist ./dist

# Copy Prisma runtime files
COPY --from=base /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=base /app/prisma ./prisma

EXPOSE 3000

# 🚀 Start app ONLY (no migrations here)
CMD ["node", "dist/index.js"]
