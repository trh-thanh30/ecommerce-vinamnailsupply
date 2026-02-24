# CI/CD Pipeline

> GitHub Actions workflows cho **ecommerce-base** – TurboRepo monorepo (NestJS + Next.js).

---

## Tổng quan

```
.github/workflows/
├── ci.yml              # CI: lint, type-check, test, build
├── docker-build.yml    # Reusable: Docker build & push lên DockerHub
├── cd-staging.yml      # CD: auto-deploy → Staging  (branch develop)
└── cd-production.yml   # CD: auto-deploy → Production (branch main / tag v*)
```

### Flow tổng quát

```
feature/* → develop ──────────────────────────────────► Staging
                  └──── PR ──► main ──────────────────► Production
                                    └── tag v*.*.* ──► Production + GitHub Release
```

---

## Workflows

### 1. CI Pipeline (`ci.yml`)

**Trigger:** Push hoặc Pull Request vào `main`, `develop`

| Job                  | Lệnh chạy                    | Mô tả                                        |
| -------------------- | ---------------------------- | -------------------------------------------- |
| `lint-and-typecheck` | `turbo run lint check-types` | Kiểm tra lint và TypeScript toàn bộ apps     |
| `test-backend`       | `pnpm test:be`               | Unit tests NestJS (upload coverage artifact) |
| `build`              | `turbo run build`            | Build tất cả apps (api, main, admin)         |
| `docker-build-check` | `docker build` (no push)     | Verify Dockerfile hợp lệ                     |

> Jobs `lint-and-typecheck` và `test-backend` chạy song song. `build` chờ lint pass. `docker-build-check` chờ build pass.

---

### 2. Reusable Docker Build (`docker-build.yml`)

**Trigger:** `workflow_call` (dùng lại từ các workflow CD)

- Build multi-arch: `linux/amd64` + `linux/arm64`
- Cache layer qua GitHub Actions (`type=gha`)
- Push lên **DockerHub** với 2 tags: custom tag + commit SHA

**Inputs:**

| Input        | Required | Mô tả                                         |
| ------------ | -------- | --------------------------------------------- |
| `image_name` | ✅       | Tên image, ví dụ: `username/ecommerce-api`    |
| `image_tag`  | ✅       | Tag, ví dụ: `staging`, `latest`, `v1.0.0`     |
| `push`       | ❌       | `true` để push lên registry (mặc định `true`) |

---

### 3. CD Staging (`cd-staging.yml`)

**Trigger:** Push vào `develop`

```
ci-check → build & push (tag: staging) → SSH deploy → prisma migrate deploy
```

- Tạo/cập nhật file `.env` từ secret `ENV_FILE_STAGING` lên server
- Pull image `staging` mới nhất
- Restart toàn bộ stack (`docker compose down && up -d`)
- Chạy `prisma migrate deploy` trong container

---

### 4. CD Production (`cd-production.yml`)

**Trigger:** Push vào `main` **hoặc** tạo git tag `v*.*.*`

```
ci-gate (full) → build & push (latest + version) → SSH deploy → migrate → GitHub Release
```

- **Zero-downtime**: chỉ restart service `backend` (`docker compose up -d --no-deps backend`)
- Tạo **GitHub Release** tự động khi deploy bằng tag
- Dọn dẹp dangling Docker images sau deploy

---

## Cấu hình GitHub Secrets & Variables

Vào **Settings → Secrets and variables → Actions** trên GitHub repository.

### Secrets

| Secret                    | Mô tả                                   |
| ------------------------- | --------------------------------------- |
| `DOCKER_USERNAME`         | DockerHub username                      |
| `DOCKER_PASSWORD`         | DockerHub access token                  |
| `STAGING_SSH_HOST`        | IP hoặc hostname staging server         |
| `STAGING_SSH_USER`        | SSH user trên staging server            |
| `STAGING_SSH_PRIVATE_KEY` | Nội dung private key SSH staging        |
| `STAGING_SSH_PORT`        | SSH port staging (mặc định `22`)        |
| `PROD_SSH_HOST`           | IP hoặc hostname production server      |
| `PROD_SSH_USER`           | SSH user trên production server         |
| `PROD_SSH_PRIVATE_KEY`    | Nội dung private key SSH production     |
| `PROD_SSH_PORT`           | SSH port production (mặc định `22`)     |
| `ENV_FILE_STAGING`        | Toàn bộ nội dung file `.env` staging    |
| `ENV_FILE_PRODUCTION`     | Toàn bộ nội dung file `.env` production |

### Variables

| Variable          | Mô tả                                                               |
| ----------------- | ------------------------------------------------------------------- |
| `DOCKER_USERNAME` | DockerHub username (cần thêm vào **Variables**, không phải Secrets) |
| `STAGING_URL`     | URL staging (hiển thị trong tab Environments)                       |
| `PRODUCTION_URL`  | URL production                                                      |

> [!NOTE]
> `DOCKER_USERNAME` cần được thêm vào **cả hai** Secrets và Variables vì được dùng ở các context khác nhau trong workflow.

---

## Thiết lập SSH

Tạo SSH key pair dành riêng cho deploy (không dùng key cá nhân):

```bash
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/deploy_key
```

- Thêm **public key** (`deploy_key.pub`) vào `~/.ssh/authorized_keys` trên server
- Thêm **private key** (`deploy_key`) vào GitHub Secret `STAGING_SSH_PRIVATE_KEY` / `PROD_SSH_PRIVATE_KEY`

---

## Branch Strategy

| Branch         | Môi trường | Trigger                                           |
| -------------- | ---------- | ------------------------------------------------- |
| `feature/*`    | —          | Tạo PR → CI chạy                                  |
| `develop`      | Staging    | Merge PR → CI + CD Staging                        |
| `main`         | Production | Merge từ develop → CI + CD Production             |
| `v*.*.*` (tag) | Production | `git tag v1.0.0` → CD Production + GitHub Release |

---

## Kích hoạt lần đầu

```bash
# 1. Commit và push workflows
git add .github/
git commit -m "ci: add github actions ci/cd workflows"
git push origin develop

# 2. Theo dõi pipeline
# → Vào tab Actions trên GitHub

# 3. Deploy production lần đầu
git checkout main
git merge develop
git push origin main

# 4. Tạo release có version
git tag v1.0.0
git push origin v1.0.0
```

---

## Xem kết quả

- **CI runs**: Tab **Actions** → chọn workflow `CI Pipeline`
- **Coverage report**: Mỗi CI run tạo artifact `coverage-report` có thể download
- **Deployment summary**: Mỗi production deploy tạo tóm tắt trong tab **Summary** của job
- **Releases**: Tab **Releases** → tự động tạo khi push tag `v*.*.*`
