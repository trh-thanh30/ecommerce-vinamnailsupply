# Optimized Dockerfile for NestJS Monorepo

# Stage 1: FFmpeg source (shared)
FROM mwader/static-ffmpeg:7.1 AS ffmpeg-source

# Stage 2: Base image for all stages
FROM node:22-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
# Install common system dependencies for Node.js on Alpine
RUN apk add --no-cache libc6-compat openssl libstdc++ ca-certificates

# Stage 3: Pruner - Prepare subsets of the monorepo
FROM base AS pruner
RUN npm install -g turbo
WORKDIR /app
COPY . .
RUN turbo prune --scope=@repo/api --docker

# Stage 4: Builder - Install dependencies and build the app
FROM base AS builder
WORKDIR /app

# Copy pruned workspace metadata
COPY --from=pruner /app/out/json/ .
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=pruner /app/out/full/apps/api/prisma ./apps/api/prisma

# Install ALL dependencies (including devDependencies for building)
RUN pnpm install --frozen-lockfile

# Copy pruned source code
COPY --from=pruner /app/out/full/ .

# Build the application
RUN pnpm run build --filter=@repo/api... && \
    echo "=== DIST STRUCTURE (debug) ===" && \
    find /app/apps/api/dist -type f -name "*.js" | head -30 || true

# Stage 5: deps-prod - Install only production dependencies
FROM base AS deps-prod
WORKDIR /app
COPY --from=pruner /app/out/json/ .
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=pruner /app/out/full/apps/api/prisma ./apps/api/prisma
RUN pnpm install --prod --frozen-lockfile

# Stage 7: Development - For local dev with volumes
FROM base AS development
WORKDIR /app
# In development, source code is mounted as a volume.
# We just need system deps and pnpm ready.
EXPOSE 3000
CMD ["pnpm", "run", "start:dev"]

# Stage 6: Runner - Final production image (Simplified for debugging)
FROM base AS runner
WORKDIR /app

# Copy EVERYTHING from builder stage (guarantees all monorepo files exist)
COPY --from=builder /app ./

# Copy FFmpeg and FFprobe binaries
COPY --from=ffmpeg-source /ffmpeg /usr/local/bin/
COPY --from=ffmpeg-source /ffprobe /usr/local/bin/

# Prepare persistent directories
RUN mkdir -p logs storage

# Ensure we have a valid environment file
RUN cp .env.production .env || true

# Railway expects app to listen on PORT env var
EXPOSE 3000

# Start command: Use the exact path we found, with diagnostic ls fallback
CMD ["sh", "-c", "if [ -f apps/api/dist/src/main.js ]; then echo 'Starting app...' && node apps/api/dist/src/main.js; else echo 'CRITICAL ERROR: main.js not found' && ls -R apps/api/dist; exit 1; fi"]