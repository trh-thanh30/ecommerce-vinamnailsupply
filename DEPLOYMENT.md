# Deployment

## Muc tieu

Flow deploy production cua repo nay:

1. GitHub Actions build image
2. Push image len Docker Hub
3. VPS `docker compose pull`
4. VPS `docker compose up -d`
5. VPS chay `prisma migrate deploy`

Khong co staging.

## Docker Hub repositories

Ban can tao 3 repository tren Docker Hub:

1. `your-dockerhub-user/ecommerce-api`
2. `your-dockerhub-user/ecommerce-main`
3. `your-dockerhub-user/ecommerce-admin`

Trang tao repo:

`https://hub.docker.com/repositories/<your-dockerhub-user>`

Sau khi tao xong, dat ten image trong GitHub Actions va trong file `.env.production`:

```env
API_IMAGE=your-dockerhub-user/ecommerce-api
MAIN_IMAGE=your-dockerhub-user/ecommerce-main
ADMIN_IMAGE=your-dockerhub-user/ecommerce-admin
IMAGE_TAG=latest
```

## GitHub configuration

### Secrets

Can dat cac secret sau trong GitHub repository:

1. `DOCKERHUB_TOKEN`
2. `PROD_SSH_HOST`
3. `PROD_SSH_USER`
4. `PROD_SSH_PRIVATE_KEY`
5. `PROD_SSH_PORT`
6. `ENV_FILE_PRODUCTION`

### Variables

Can dat cac variable sau:

1. `DOCKER_USERNAME`
2. `PRODUCTION_NEXT_PUBLIC_API_URL`
3. `PRODUCTION_STRIPE_PUBLIC_KEY`
4. `PRODUCTION_URL`
5. `ENABLE_PROD_DEPLOY`

Vi du:

```text
DOCKER_USERNAME=your-dockerhub-user
PRODUCTION_NEXT_PUBLIC_API_URL=https://api.example.com/api/v1
PRODUCTION_STRIPE_PUBLIC_KEY=pk_live_xxxxxxxxxxxxxxxxx
PRODUCTION_URL=https://shop.example.com
ENABLE_PROD_DEPLOY=false
```

## VPS preparation

Tren VPS, can co:

1. Docker
2. Docker Compose plugin
3. SSH access
4. Port mo cho reverse proxy hoac app

Vi du cai Docker tren Ubuntu:

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker
docker --version
docker compose version
```

## Production env file

Tao file `.env.production` tren local dua theo:

[.env.production.example](/home/trh_thanh30/Documents/ecommerce-base/.env.production.example)

Luu y:

1. `DB_HOST=db` va `REDIS_HOST=redis` khi chay trong `docker-compose.deploy.yml`
2. `NEXT_PUBLIC_API_URL` phai la public URL cua API
3. `NEXT_PUBLIC_STRIPE_PUBLIC_KEY` la publishable key, khong phai secret key

## Docker compose deploy

File deploy dung image tu Docker Hub:

[docker-compose.deploy.yml](/home/trh_thanh30/Documents/ecommerce-base/docker-compose.deploy.yml)

Services:

1. `db`
2. `redis`
3. `backend`
4. `storefront`
5. `admin`

## Make commands

Repo da co cac lenh `make` cho deploy bang Docker Hub image:

### Dang nhap Docker Hub

```bash
make docker-login DOCKER_USERNAME=your-dockerhub-user DOCKERHUB_TOKEN=your-token
```

### Pull image moi nhat

```bash
make docker-pull-images DEPLOY_ENV_FILE=.env.production
```

### Start production stack

```bash
make deploy-up DEPLOY_ENV_FILE=.env.production
```

### Stop production stack

```bash
make deploy-down DEPLOY_ENV_FILE=.env.production
```

### Restart production stack

```bash
make deploy-restart DEPLOY_ENV_FILE=.env.production
```

### Run DB migration

```bash
make deploy-migrate DEPLOY_ENV_FILE=.env.production
```

### Full pull + up + migrate

```bash
make deploy-pull DEPLOY_ENV_FILE=.env.production
```

### Xem logs

```bash
make deploy-logs DEPLOY_ENV_FILE=.env.production
```

### Xem trang thai container

```bash
make deploy-ps DEPLOY_ENV_FILE=.env.production
```

### Don dep image cu

```bash
make deploy-prune
```

## GitHub Actions production flow

Workflow production nam o:

[cd-production.yml](/home/trh_thanh30/Documents/ecommerce-base/.github/workflows/cd-production.yml)

No se:

1. detect service nao thay doi
2. build va push image can thiet
3. neu push `main` hoac `develop`, workflow van chay build/push image
4. chi deploy len VPS khi `ENABLE_PROD_DEPLOY=true` va branch la `main`
5. ghi `.env`
6. tai `docker-compose.deploy.yml`
7. `docker compose pull`
8. `docker compose up -d`
9. chay migration

## Docker Hub checklist

Truoc khi deploy, check cac muc sau:

1. Da tao 3 repositories tren Docker Hub
2. `DOCKER_USERNAME` trong GitHub dung voi namespace Docker Hub
3. `DOCKERHUB_TOKEN` la access token, khong dung password account
4. Image names trong workflow va `.env.production` khop nhau
5. VPS co the `docker login` vao Docker Hub
6. VPS co the pull duoc:
   `docker pull your-dockerhub-user/ecommerce-api:latest`
7. VPS co `.env` day du secrets production
8. Domain/reverse proxy da route:
   - `api.example.com -> :3000`
   - `shop.example.com -> :3001`
   - `admin.example.com -> :3002`

## Reverse proxy

Repo nay hien moi dung Docker Compose. Reverse proxy co the dat ben ngoai bang:

1. Nginx tren VPS
2. Caddy
3. Traefik

Neu chua dung reverse proxy, ban van co the test tam bang:

1. `http://<vps-ip>:3000`
2. `http://<vps-ip>:3001`
3. `http://<vps-ip>:3002`

## First deployment checklist

1. Tao Docker Hub repositories
2. Dat GitHub secrets va variables
3. Tao `.env.production`
4. Dat `ENABLE_PROD_DEPLOY=false` neu chi muon test build/push image
5. Push len `develop` hoac `main`
6. Xac nhan GitHub Action push image thanh cong
7. Xac nhan local hoac VPS pull image thanh cong
8. Kiem tra `docker compose ps`
9. Kiem tra logs cua `backend`, `storefront`, `admin`
10. Kiem tra migration da chay
11. Khi co VPS that, doi `ENABLE_PROD_DEPLOY=true`
