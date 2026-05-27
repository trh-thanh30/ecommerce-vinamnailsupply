# CI/CD Pipeline

GitHub Actions workflows cho `ecommerce-base`.

## Workflows

```text
.github/workflows/
├── ci.yml
├── docker-build.yml
└── cd-production.yml
```

## Flow

```text
push / pull_request -> Telegram start -> CI -> Telegram result
push main/develop   -> Telegram start -> build image -> push Docker Hub -> deploy production when ENABLE_PROD_DEPLOY=true -> Telegram result
```

## `ci.yml`

Trigger:

1. `push` vao moi branch
2. `pull_request` vao `main`, `develop`

No detect thay doi theo tung app:

1. `api`
2. `main`
3. `admin`

Va chi chay lint / test / build cho phan lien quan.

## `docker-build.yml`

Reusable workflow de:

1. build Docker image
2. tag image bang custom tag + commit SHA
3. push len Docker Hub

Inputs chinh:

1. `image_name`
2. `image_tag`
3. `dockerfile`
4. `build_args`
5. `push`

## `cd-production.yml`

Trigger:

1. `push` vao `main`, `develop`
2. `workflow_dispatch`

No se:

1. detect service thay doi
2. build image can thiet
3. push image len Docker Hub
4. chi deploy len VPS khi `ENABLE_PROD_DEPLOY=true` va branch la `main`
5. SSH vao VPS
6. ghi file `.env`
7. tai `docker-compose.deploy.yml`
8. `docker compose pull`
9. `docker compose up -d`
10. `prisma migrate deploy`

## Required GitHub secrets

1. `DOCKERHUB_TOKEN`
2. `PROD_SSH_HOST`
3. `PROD_SSH_USER`
4. `PROD_SSH_PRIVATE_KEY`
5. `PROD_SSH_PORT`
6. `ENV_FILE_PRODUCTION`
7. `CI_TELEGRAM_BOT_TOKEN`
8. `CI_TELEGRAM_CHAT_ID`
9. `OPS_TELEGRAM_BOT_TOKEN`
10. `OPS_TELEGRAM_CHAT_ID`

## Telegram notifications

Telegram notifications are sent by `.github/actions/telegram-notify`.

Required setup in GitHub repository settings:

1. Add `CI_TELEGRAM_BOT_TOKEN` and `CI_TELEGRAM_CHAT_ID` to Actions secrets for CI/CD workflow messages.
2. Add `OPS_TELEGRAM_BOT_TOKEN` and `OPS_TELEGRAM_CHAT_ID` to Actions secrets for backup DB and cron job messages on the VPS.
3. Make sure both bots have been started by the user or added to the target groups/channels.

Each message includes:

1. repository
2. workflow name
3. event
4. branch/ref
5. actor who triggered the workflow
6. commit author
7. commit SHA
8. commit message
9. commit link
10. GitHub Actions run link
11. per-job result summary

## Required GitHub variables

1. `DOCKER_USERNAME`
2. `PRODUCTION_NEXT_PUBLIC_API_URL`
3. `PRODUCTION_NEXT_PUBLIC_STOREFRONT_URL`
4. `PRODUCTION_STRIPE_PUBLIC_KEY`
5. `PRODUCTION_URL`
6. `ENABLE_PROD_DEPLOY`

## Deployment reference

Chi tiet deploy production nam o:

[DEPLOYMENT.md](/home/trh_thanh30/Documents/ecommerce-base/DEPLOYMENT.md)
