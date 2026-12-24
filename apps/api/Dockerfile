# syntax=docker/dockerfile:1.7
# Optimized Dockerfile for NestJS Monorepo

FROM node:22.23.4-alpine3.24@sha256:fe4f6d74e20370acb04ad889077d14d0f64a9c8ea6a42bc60cddf1e844699914 AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate
# Install common system dependencies for Node.js on Alpine
RUN apk add --no-cache libc6-compat openssl libstdc++ ca-certificates

# Runtime stages only need Node.js. Upgrade fixable Alpine packages and remove
# package managers bundled in the upstream image so their build-time dependency
# trees are not shipped or exposed in production.
FROM node:22.23.4-alpine3.24@sha256:fe4f6d74e20370acb04ad889077d14d0f64a9c8ea6a42bc60cddf1e844699914 AS runtime-base
RUN apk upgrade --no-cache --available \
    && apk add --no-cache \
      'busybox>=1.37.0-r35' \
      'cups-libs>=2.4.20-r0' \
      'dbus-libs>=1.16.6-r0' \
      'glib>=2.88.4-r1' \
      'sqlite-libs>=3.54.1-r1' \
      libc6-compat openssl libstdc++ ca-certificates \
    && rm -rf /usr/local/lib/node_modules/npm \
      /usr/local/lib/node_modules/corepack \
      /opt/yarn-v1.22.22 \
    && rm -f /usr/local/bin/npm \
      /usr/local/bin/npx \
      /usr/local/bin/corepack \
      /usr/local/bin/pnpm \
      /usr/local/bin/pnpx \
      /usr/local/bin/yarn \
      /usr/local/bin/yarnpkg

# Stage 3: Pruner - Prepare subsets of the monorepo
FROM base AS pruner
RUN npm install -g turbo@2.8.10
WORKDIR /app
COPY . .
RUN turbo prune @repo/api @repo/api-migrator @repo/api-pdf-renderer --docker

# Stage 4: Builder - Install dependencies and build the app
FROM base AS builder
WORKDIR /app

# Copy pruned workspace metadata
COPY --from=pruner /app/out/json/ .
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
# Prisma postinstall reads the schema path from the root package.json config.
COPY --from=pruner /app/out/full/apps/api/prisma ./apps/api/prisma

# Install ALL dependencies (including devDependencies for building). The cache
# remains outside image layers and is reused by BuildKit/GitHub Actions.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile

# Copy pruned source code
COPY --from=pruner /app/out/full/ .

# Build the API and its generated Tailwind stylesheet while build dependencies
# are still available. Tailwind is not needed in the production runtime.
RUN pnpm --filter @repo/shared run build \
    && pnpm --filter @repo/api run tw:build \
    && pnpm --filter @repo/api run build

# Create independent production artifacts for the long-running API and the
# one-shot migration tool.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm --filter @repo/api deploy --prod --ignore-scripts /prod/api \
    && pnpm --filter @repo/api-migrator deploy --prod --ignore-scripts /prod/migrator \
    && pnpm --filter @repo/api-pdf-renderer deploy --prod --ignore-scripts /prod/pdf \
    && mkdir -p /prod/migrator/apps/api \
    && cp -R apps/api/dist/invoice-audit /prod/migrator/invoice-audit \
    && cp -R apps/api/prisma /prod/migrator/apps/api/prisma \
    && cp apps/api/prisma.config.ts /prod/migrator/apps/api/prisma.config.ts

# Generate Prisma Client in the lean runtime artifact with the CLI available in
# the builder. The generated client remains available after the CLI is omitted.
RUN cd /prod/api \
    && node /app/apps/api/node_modules/prisma/build/index.js generate \
      --config prisma.config.ts \
      --schema prisma/schema.prisma

# Sharp ships its musl native runtime as optional dependencies. Verify the
# deployed API artifact contains them before the API and worker images are cut.
RUN cd /prod/api \
    && node -e "require('sharp')"

# Load the deployed dashboard module during the image build. This catches the
# backend-safe shared entrypoint regression without bootstrapping AppModule,
# whose configuration intentionally requires deploy-time environment secrets.
RUN cd /prod/api \
    && node -e "require('./dist/module/dashboard/dashboard.service.js')"

# Generate the client used by optional production seed commands in the
# migration image.
RUN cd /prod/migrator \
    && node node_modules/prisma/build/index.js generate \
      --config apps/api/prisma.config.ts \
      --schema apps/api/prisma/schema.prisma

# One-shot tools image used by deployment jobs for migrations and invoice audit.
FROM runtime-base AS migrator
WORKDIR /app
COPY --from=builder --chown=node:node /prod/migrator ./
USER node
CMD ["sh", "-lc", "node node_modules/prisma/build/index.js --config apps/api/prisma.config.ts migrate deploy --schema=apps/api/prisma/schema.prisma"]

# Shared production runtime for the API and background workers.
FROM runtime-base AS runtime
WORKDIR /app

# Security: Don't run as root
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nestjs

# Copy only the production deploy output instead of the full monorepo
# node_modules tree with build/test tooling.
COPY --from=builder --chown=nestjs:nodejs /prod/api ./apps/api

# Prepare the local log directory. Production file storage is provided by MinIO.
RUN mkdir -p logs && chown -R nestjs:nodejs logs

# Background workers do not render invoice PDFs. Compose overrides the command
# for each worker process.
FROM runtime AS worker-runner
USER nestjs
CMD ["node", "apps/api/dist/workers/email/worker.main.js"]

# The HTTP API delegates invoice rendering to the internal PDF service.
FROM runtime AS runner
USER nestjs
EXPOSE 3000
CMD ["node", "apps/api/dist/main"]

# Chromium is isolated in a small internal PDF rendering service.
FROM runtime-base AS pdf-runner
WORKDIR /app
RUN apk add --no-cache \
    chromium \
    nss \
    freetype \
    harfbuzz \
    ca-certificates \
    ttf-freefont

ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true

COPY --from=builder --chown=node:node /prod/pdf ./

USER node
EXPOSE 3001
CMD ["node", "server.mjs"]

# Stage 7: Development - For local dev with volumes
FROM base AS development
WORKDIR /app
# In development, source code is mounted as a volume.
# We just need system deps and pnpm ready.
EXPOSE 3000
CMD ["pnpm", "run", "start:dev"]
