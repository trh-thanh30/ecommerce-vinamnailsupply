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
COPY --from=pruner /app/out/full/apps/api/prisma.config.ts ./apps/api/prisma.config.ts

# Install ALL dependencies (including devDependencies for building)
RUN pnpm install --frozen-lockfile

# Copy pruned source code
COPY --from=pruner /app/out/full/ .

# Build the application
RUN pnpm run build --filter=@repo/api...

# Create an isolated deployment of the API app (this strips out unnecessary monorepo files
# and resolves all workspace symlinks into a clean, standalone folder)
RUN pnpm --filter=@repo/api --prod deploy /app/pruned-deploy

# Stage 5: Runner - Final production image
FROM base AS runner
WORKDIR /app

# Copy FFmpeg and FFprobe binaries
COPY --from=ffmpeg-source /ffmpeg /usr/local/bin/
COPY --from=ffmpeg-source /ffprobe /usr/local/bin/

# Chromium is required by puppeteer-core for HTML invoice PDF rendering.
RUN apk add --no-cache \
    chromium \
    nss \
    freetype \
    harfbuzz \
    ca-certificates \
    ttf-freefont

ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true

# Prepare persistent directories
RUN mkdir -p logs storage/public storage/private storage/temp

# Add non-root user
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nestjs

# Change ownership of persistent directories
RUN chown -R nestjs:nodejs logs storage

# Copy the isolated deployed app from the builder
COPY --from=builder --chown=nestjs:nodejs /app/pruned-deploy/ ./



# IMPORTANT: Ensure Prisma schema and client are correctly copied and generated
# because `pnpm deploy` sometimes skips nested relative postinstall generations
COPY --from=builder --chown=nestjs:nodejs /app/apps/api/prisma ./prisma
RUN npx prisma generate

USER nestjs
EXPOSE 3000

# Start command: Using the robust railway-run script
CMD ["sh", "scripts/railway-run.sh"]
