# Deployment

## Muc tieu

Flow deploy hien tai cua repo:

1. GitHub Actions build image
2. Push image len Docker Hub
3. GitHub Actions SSH vao VPS
4. Ghi `.env`, `docker-compose.deploy.yml`, va `Makefile` len VPS
5. VPS chay `make vps-deploy`
6. VPS `docker compose pull`
7. VPS `docker compose up -d`
8. VPS chay `prisma migrate deploy`

Repo hien khong co staging rieng. Workflow dang cho phep deploy tu `main` va `develop`, nen can can nhac ky truoc khi de `develop` deploy vao production VPS.

## Docker Hub repositories

Ban can tao 3 repository tren Docker Hub:

1. `your-dockerhub-user/ecommerce-api`
2. `your-dockerhub-user/ecommerce-main`
3. `your-dockerhub-user/ecommerce-admin`

Trang tao repo:

`https://hub.docker.com/repositories/<your-dockerhub-user>`

Workflow su dung cac image:

```text
<docker-username>/ecommerce-api:latest
<docker-username>/ecommerce-main:latest
<docker-username>/ecommerce-admin:latest
```

## GitHub configuration

### Secrets

Can dat cac secret sau trong GitHub repository:

1. `DOCKER_USERNAME`
2. `DOCKERHUB_TOKEN`
3. `PROD_SSH_HOST`
4. `PROD_SSH_USER`
5. `PROD_SSH_PRIVATE_KEY`
6. `PROD_SSH_PORT`
7. `ENV_FILE_PRODUCTION`

Luu y:

1. `PROD_SSH_PRIVATE_KEY` phai la private key dang:

```text
-----BEGIN OPENSSH PRIVATE KEY-----
...
-----END OPENSSH PRIVATE KEY-----
```

2. `ENV_FILE_PRODUCTION` la toan bo noi dung file env production, nhung khi deploy len VPS se duoc ghi thanh file `.env`.
3. `DOCKERHUB_TOKEN` nen la Docker Hub Personal Access Token, khong dung password account.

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
ENABLE_PROD_DEPLOY=true
```

## VPS preparation

Tren VPS, can co:

1. Ubuntu LTS
2. Docker
3. Docker Compose plugin
4. `make`
5. SSH access
6. Port mo cho reverse proxy hoac app

Vi du cai dependency tren Ubuntu:

```bash
apt update && apt upgrade -y
apt install -y ca-certificates curl gnupg ufw git make
curl -fsSL https://get.docker.com | sh
docker --version
docker compose version
```

Neu dung firewall:

```bash
ufw allow OpenSSH
ufw allow 80
ufw allow 443
ufw enable
```

## SSH setup cho GitHub Actions

GitHub Actions can SSH key hop le de vao VPS.

Flow dung:

1. Tao key tren may local:

```bash
ssh-keygen -t ed25519 -C "github-actions-deploy"
```

2. Lay public key:

```bash
cat ~/.ssh/id_ed25519.pub
```

3. Add public key vao VPS, vi du voi `root`:

```bash
mkdir -p /root/.ssh
chmod 700 /root/.ssh
printf '%s\n' 'ssh-ed25519 AAAA... github-actions-deploy' >> /root/.ssh/authorized_keys
chmod 600 /root/.ssh/authorized_keys
```

4. Test tu local:

```bash
ssh -i ~/.ssh/id_ed25519 root@<vps-ip>
```

Neu lenh nay con hoi root password, nghia la SSH key auth chua dung.

## Production env file

Tren local, tao file env production dua theo:

[.env.production.example](/home/trh_thanh30/Documents/ecommerce-base/.env.production.example)

Luu y:

1. Noi dung file nay duoc copy vao GitHub secret `ENV_FILE_PRODUCTION`
2. Tren VPS, workflow se ghi noi dung do thanh `~/ecommerce-production/.env`
3. `DB_HOST=db` va `REDIS_HOST=redis` khi chay trong [docker-compose.deploy.yml](/home/trh_thanh30/Documents/ecommerce-base/docker-compose.deploy.yml)
4. `NEXT_PUBLIC_API_URL` phai la public URL cua API
5. `NEXT_PUBLIC_STRIPE_PUBLIC_KEY` la publishable key, khong phai secret key
6. Production admin/API cung site nen cookie nen dat:
   `COOKIE_DOMAIN=.vinamnailsupply.co.uk`, `COOKIE_SECURE=true`,
   `COOKIE_SAME_SITE=lax`, `COOKIE_PARTITIONED=false`

## Docker compose deploy

File deploy:

[docker-compose.deploy.yml](/home/trh_thanh30/Documents/ecommerce-base/docker-compose.deploy.yml)

Services:

1. `db`
2. `redis`
3. `backend`
4. `storefront`
5. `admin`

Port mapping mac dinh:

1. `backend -> 3000`
2. `storefront -> 3001`
3. `admin -> 3002`

## Make commands

Repo hien dung chung [Makefile](/home/trh_thanh30/Documents/ecommerce-base/Makefile) cho local va VPS.

### Local / generic deploy targets

Co the dung voi env file tuy chon:

```bash
make prod-pull DEPLOY_ENV_FILE=.env.production
make prod-up DEPLOY_ENV_FILE=.env.production
make prod-migrate DEPLOY_ENV_FILE=.env.production
make prod-seed DEPLOY_ENV_FILE=.env.production
make prod-logs DEPLOY_ENV_FILE=.env.production SERVICE=backend
```

### VPS targets

Tren VPS, workflow ghi runtime env thanh `.env`, vi vay dung nhom lenh `vps-*`:

```bash
make vps-deploy
make vps-seed
make vps-health
make vps-logs SERVICE=backend
make vps-shell SERVICE=backend
```

Y nghia:

1. `make vps-deploy` = safe deploy flow: `prepare storage + pull + migrate + up -d + wait /health/live`
2. `make vps-seed` = seed data vao database dang chay tren VPS
3. `make vps-health` = xem nhanh logs cua `backend`, `storefront`, `admin`

Safe deploy khong stop stack truoc khi deploy. Migration chay truoc khi recreate app containers de tranh app moi boot tren schema cu. Sau `up -d`, script se poll `http://127.0.0.1:3000/health/live`; neu health fail thi in logs backend va fail deploy.

Luu y: voi Docker Compose single backend, van co the co mot khoang reconnect rat ngan khi container backend bi recreate. De gan nhu zero downtime tuyet doi can blue-green hoac scale nhieu backend replica qua reverse proxy.

## GitHub Actions production flow

Workflow:

[.github/workflows/cd-production.yml](/home/trh_thanh30/Documents/ecommerce-base/.github/workflows/cd-production.yml)

No se:

1. detect service nao thay doi
2. build va push image can thiet
3. deploy khi:
   `ENABLE_PROD_DEPLOY=true`
4. branch deploy duoc phep hien tai la:
   `main` hoac `develop`
5. `checkout` repo trong runner
6. doc `docker-compose.deploy.yml` va `Makefile` tu repo
7. SSH vao VPS
8. ghi `.env`, `docker-compose.deploy.yml`, `Makefile` len VPS
9. chay:

```bash
make vps-deploy
make vps-prune
```

Luu y:

1. Workflow khong con `curl` file tu `raw.githubusercontent.com`
2. Cach nay phu hop hon cho repo private

## Manual deploy tren VPS

Neu muon deploy tay tren VPS:

```bash
cd ~/ecommerce-production
make vps-deploy
```

Neu muon seed data:

```bash
cd ~/ecommerce-production
make vps-seed
```

Neu muon xem trang thai:

```bash
cd ~/ecommerce-production
make vps-status
make vps-health
```

## Docker Hub checklist

Truoc khi deploy, check cac muc sau:

1. Da tao 3 repositories tren Docker Hub
2. `DOCKER_USERNAME` trong GitHub dung voi namespace Docker Hub
3. `DOCKERHUB_TOKEN` la access token
4. GitHub secrets va variables da dat day du
5. VPS co the `docker login` vao Docker Hub
6. VPS co the pull duoc image:
   `docker pull your-dockerhub-user/ecommerce-api:latest`
7. VPS co `make`, `docker`, `docker compose`
8. VPS co quyen SSH bang public key, khong chi bang password
9. Domain/reverse proxy da route dung neu deploy production that

## Reverse proxy

Repo hien moi dung Docker Compose. Reverse proxy co the dat ben ngoai bang:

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
4. Copy noi dung `.env.production` vao secret `ENV_FILE_PRODUCTION`
5. Cau hinh SSH key auth vao VPS
6. Cai Docker, Docker Compose, `make` tren VPS
7. Push len `main` hoac `develop`, hoac chay `workflow_dispatch`
8. Xac nhan GitHub Action build/push image thanh cong
9. Xac nhan job deploy SSH vao VPS thanh cong
10. Kiem tra `make vps-status`
11. Kiem tra `make vps-health`
12. Chi seed data khi chac chan muon dua sample data vao database production
