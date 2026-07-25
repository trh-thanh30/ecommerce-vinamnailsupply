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
push main/develop   -> Telegram start -> build image -> push Docker Hub -> deploy production khi ENABLE_PROD_DEPLOY=true -> Telegram result
```

## `ci.yml`

Trigger:

1. `push` vào mọi branch
2. `pull_request` vào `main`, `develop`

Workflow phát hiện thay đổi theo từng app:

1. `api`
2. `main`
3. `admin`

Và chỉ chạy lint / test / build cho phần liên quan.

## `docker-build.yml`

Reusable workflow để:

1. build Docker image
2. tag image bằng custom tag + commit SHA
3. push lên Docker Hub

Inputs chính:

1. `image_name`
2. `image_tag`
3. `dockerfile`
4. `build_args`
5. `push`

## `cd-production.yml`

Trigger:

1. `push` vào `main`
2. `workflow_dispatch`

Workflow sẽ:

1. phát hiện service thay đổi
2. build image cần thiết; bốn API target dùng chung một Buildx runner/cache
3. push cả tag `latest` và tag bất biến `sha-<full-commit-sha>` lên Docker Hub
4. chỉ deploy lên VPS khi `ENABLE_PROD_DEPLOY=true` và branch là `main` hoặc `develop`
5. SSH vào VPS
6. ghi file `.env`
7. tải `docker-compose.deploy.yml`
8. giữ lại SHA tag đã deploy của service không đổi và `docker compose pull`
9. chạy `prisma migrate deploy` bằng image migrator một lần
10. `docker compose up -d`, gồm PDF renderer nội bộ không expose ra Internet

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

Thông báo Telegram được gửi qua `.github/actions/send-telegram-notification`, action này gọi package `packages/telegram` để render nội dung và gửi message.

Cấu hình cần có trong GitHub repository settings:

1. Thêm `CI_TELEGRAM_BOT_TOKEN` và `CI_TELEGRAM_CHAT_ID` vào Actions secrets cho thông báo CI/CD.
2. Thêm `OPS_TELEGRAM_BOT_TOKEN` và `OPS_TELEGRAM_CHAT_ID` vào Actions secrets cho thông báo backup DB và cron job trên VPS.
3. Nếu dùng Telegram forum topic, thêm `CI_TELEGRAM_MESSAGE_THREAD_ID`.
4. Đảm bảo bot đã được user start hoặc đã được thêm vào group/channel đích.
5. Có thể đặt GitHub variable `CI_TELEGRAM_MODE` là `text`, `image`, hoặc `both`; nếu không đặt thì mặc định là `text`.

Mỗi message bao gồm:

1. repository
2. tên workflow
3. event
4. branch/ref
5. actor kích hoạt workflow
6. tác giả commit
7. commit SHA
8. message của commit
9. link commit
10. link GitHub Actions run
11. tóm tắt kết quả theo từng job

## Required GitHub variables

1. `DOCKER_USERNAME`
2. `PRODUCTION_NEXT_PUBLIC_API_URL`
3. `PRODUCTION_NEXT_PUBLIC_STOREFRONT_URL`
4. `PRODUCTION_STRIPE_PUBLIC_KEY`
5. `PRODUCTION_URL`
6. `ENABLE_PROD_DEPLOY`

## Deployment reference

Chi tiết deploy production nằm ở:

[DEPLOYMENT.md](/home/trh_thanh30/Documents/ecommerce-base/DEPLOYMENT.md)
