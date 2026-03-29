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
RUN pnpm install --prod --frozen-lockfile

# Stage 6: Runner - Final production image
FROM base AS runner
WORKDIR /app

# Copy FFmpeg and FFprobe binaries
COPY --from=ffmpeg-source /ffmpeg /usr/local/bin/
COPY --from=ffmpeg-source /ffprobe /usr/local/bin/

# Security: Don't run as root
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nestjs

# Copy production node_modules and built assets
COPY --from=deps-prod --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/dist ./apps/api/dist
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder --chown=nestjs:nodejs /app/package.json ./package.json

# Copy required workspace packages
COPY --from=builder --chown=nestjs:nodejs /app/packages ./packages

# Copy runtime assets
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/public ./apps/api/public

# Prepare persistent directories
RUN mkdir -p logs storage && chown -R nestjs:nodejs logs storage

USER nestjs
EXPOSE 3000

# Dynamically find and run main.js (works for both dist/main.js and dist/src/main.js)
CMD ["sh", "-c", "MAIN=$(find /app/apps/api/dist -name 'main.js' ! -path '*worker*' | head -1) && if [ -z \"$MAIN\" ]; then echo 'ERROR: main.js not found in apps/api/dist' && ls -R /app/apps/api/dist; else echo \"Starting NestJS: $MAIN\" && node \"$MAIN\"; fi"]

# Stage 7: Development - For local dev with volumes
FROM base AS development
WORKDIR /app
# In development, source code is mounted as a volume.
# We just need system deps and pnpm ready.
EXPOSE 3000
CMD ["pnpm", "run", "start:dev"]