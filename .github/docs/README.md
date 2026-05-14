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
push / pull_request -> CI
push main/develop   -> build image -> push Docker Hub
push main           -> deploy production when ENABLE_PROD_DEPLOY=true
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
