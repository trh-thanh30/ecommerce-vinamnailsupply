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
# Prisma postinstall reads the schema path from the root package.json config.
COPY --from=pruner /app/out/full/apps/api/prisma ./apps/api/prisma

# Install ALL dependencies (including devDependencies for building)
RUN pnpm install --frozen-lockfile

# Copy pruned source code
COPY --from=pruner /app/out/full/ .

# Build the application
RUN pnpm run build --filter=@repo/api...

# Create a production-only deployable package for the API workspace.
RUN pnpm --filter @repo/api deploy --prod /prod/api

# The root workspace still has older API dependencies, so pnpm deploy can leave
# @prisma/client linked to the root version. Force the deployed API package to
# use the version declared by apps/api/package.json.
RUN set -eux; \
    prisma_client_version="$(node -p "require('/prod/api/package.json').dependencies['@prisma/client'].replace(/^[~^]/, '')")"; \
    prisma_client_dir="$(find /prod/api/node_modules/.pnpm -maxdepth 1 -type d -name "@prisma+client@${prisma_client_version}*" | head -n 1)"; \
    test -n "$prisma_client_dir"; \
    rm -f /prod/api/node_modules/@prisma/client; \
    ln -s "../.pnpm/$(basename "$prisma_client_dir")/node_modules/@prisma/client" /prod/api/node_modules/@prisma/client; \
    cd /prod/api; \
    node node_modules/prisma/build/index.js generate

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

# Security: Don't run as root
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nestjs

# Copy only the production deploy output instead of the full monorepo
# node_modules tree with build/test tooling.
COPY --from=builder --chown=nestjs:nodejs /prod/api ./apps/api

# Prepare persistent directories
RUN mkdir -p logs storage && chown -R nestjs:nodejs logs storage

USER nestjs
EXPOSE 3000

CMD ["node", "apps/api/dist/main"]

# Stage 7: Development - For local dev with volumes
FROM base AS development
WORKDIR /app
# In development, source code is mounted as a volume.
# We just need system deps and pnpm ready.
EXPOSE 3000
CMD ["pnpm", "run", "start:dev"]
