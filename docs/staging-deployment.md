# 🚀 Hướng Dẫn Deploy Staging Environment

> **Nhánh git:** `develop`  
> **Backend (BE):** [Railway](https://railway.app) — NestJS API  
> **Frontend (FE):** [Vercel](https://vercel.com) — Next.js Storefront (`apps/main`)  
> **Admin Panel:** [Vercel](https://vercel.com) — Next.js Admin (`apps/admin`)

---

## Mục lục

1. [Yêu cầu trước khi bắt đầu](#1-yêu-cầu-trước-khi-bắt-đầu)
2. [Chuẩn bị nhánh develop](#2-chuẩn-bị-nhánh-develop)
3. [Deploy Backend lên Railway](#3-deploy-backend-lên-railway)
4. [Deploy Frontend (Storefront) lên Vercel](#4-deploy-frontend-storefront-lên-vercel)
5. [Deploy Admin Panel lên Vercel](#5-deploy-admin-panel-lên-vercel)
6. [Cấu hình biến môi trường staging](#6-cấu-hình-biến-môi-trường-staging)
7. [Chạy Database Migrations](#7-chạy-database-migrations)
8. [Kiểm tra sau khi deploy](#8-kiểm-tra-sau-khi-deploy)
9. [Các lỗi thường gặp & cách xử lý](#9-các-lỗi-thường-gặp--cách-xử-lý)

---

## 1. Yêu cầu trước khi bắt đầu

| Công cụ           | Yêu cầu                                       |
| ----------------- | --------------------------------------------- |
| Git               | Đã cấu hình với repository                    |
| Node.js           | >= 22.x                                       |
| pnpm              | >= 9.x                                        |
| Tài khoản Railway | [railway.app](https://railway.app) (miễn phí) |
| Tài khoản Vercel  | [vercel.com](https://vercel.com) (miễn phí)   |
| Tài khoản GitHub  | Để connect Railway & Vercel với repo          |

> [!IMPORTANT]
> Railway free plan cung cấp $5 credit/tháng. Vercel free (Hobby) cho phép deploy không giới hạn dự án. Cần đảm bảo repo đã được push lên GitHub/GitLab.

---

## 2. Chuẩn bị nhánh develop

### 2.1 Kiểm tra nhánh local

```bash
# Chuyển sang nhánh develop
git checkout develop

# Pull code mới nhất
git pull origin develop

# Kiểm tra code build thành công ở local trước
cd /path/to/ecommerce-base
pnpm install
pnpm run build --filter=@repo/api
pnpm run build --filter=@repo/main
pnpm run build --filter=@repo/admin
```

### 2.2 Đảm bảo `.gitignore` đúng

Các file sau **không nên** commit lên git:

- `.env`, `.env.development`, `.env.production`
- `node_modules/`
- `.next/`, `dist/`

---

## 3. Deploy Backend lên Railway

### 3.1 Tạo project trên Railway

1. Truy cập [railway.app](https://railway.app) → **Login with GitHub**
2. Click **New Project** → **Deploy from GitHub Repo**
3. Chọn repository `ecommerce-base`
4. Railway sẽ tự động detect code, click **Deploy Now**

### 3.2 Cấu hình service API

Sau khi tạo project, Railway sẽ tạo một service. Vào Settings của service:

**Build Configuration:**

- **Root Directory:** `/` _(để Railway dùng Dockerfile ở root)_
- **Dockerfile Path:** `apps/api/Dockerfile` _(hoặc `Dockerfile` nếu copy lên root)_
- **Watch Patterns:** `apps/api/**`, `packages/**`

> [!NOTE]
> Dockerfile hiện tại nằm tại `apps/api/Dockerfile`. Railway cần được trỏ đến đúng path này hoặc bạn có thể copy Dockerfile lên root của monorepo.

**Cách đơn giản nhất — copy Dockerfile lên root:**

```bash
# Từ root của project
cp apps/api/Dockerfile ./Dockerfile
git add Dockerfile
git commit -m "chore: add root Dockerfile for Railway deployment"
git push origin develop
```

Nội dung Dockerfile ở root giống hệt `apps/api/Dockerfile` (đã có sẵn, chỉ cần copy).

### 3.3 Thêm Services phụ trợ (PostgreSQL & Redis)

**Thêm PostgreSQL:**

1. Trong Railway project → **New Service** → **Database** → **Add PostgreSQL**
2. Sau khi tạo xong, vào tab **Variables** của PostgreSQL service → copy `DATABASE_URL`

**Thêm Redis:**

1. **New Service** → **Database** → **Add Redis**
2. Vào **Variables** → copy `REDIS_URL`

### 3.4 Cấu hình Environment Variables cho API service

Vào service API → tab **Variables** → click **RAW Editor** rồi paste toàn bộ:

```env
NODE_ENV=staging
TZ=Asia/Ho_Chi_Minh

# App
APP_NAME="Ecommerce API"
APP_VERSION="1.0.0"
BE_PORT=3000

# Auth & Security
JWT_ACCESS_SECRET=<generate_random_64_chars>
JWT_REFRESH_SECRET=<generate_random_64_chars>
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
JWT_SECRET=<generate_random_64_chars>
JWT_EXPIRES_IN=24h
BCRYPT_ROUNDS=12

# Database — lấy từ PostgreSQL service Railway
DATABASE_URL=<DATABASE_URL_từ_Railway_PostgreSQL>

# Redis — lấy từ Redis service Railway
REDIS_URL=<REDIS_URL_từ_Railway_Redis>

# Frontend URLs (điền sau khi deploy FE)
FRONTEND_URL=https://<your-storefront>.vercel.app
ADMIN_URL=https://<your-admin>.vercel.app
BACKEND_URL=https://<your-api>.railway.app
CORS_ORIGINS=https://<your-storefront>.vercel.app,https://<your-admin>.vercel.app

# Storage
STORAGE_DRIVER=local
STORAGE_ROOT_DIR=./storage
STORAGE_PUBLIC_DIR_NAME=public
STORAGE_PRIVATE_DIR_NAME=private
STORAGE_TEMP_DIR_NAME=temp
ASSET_CDN_URL=https://<your-api>.railway.app/cdn
ASSET_MAX_FILE_SIZE=10485760
ASSET_ALLOWED_MIME_TYPES=image/jpeg,image/png,image/gif,image/webp,image/svg+xml,video/mp4,video/quicktime,audio/mpeg,audio/wav,application/pdf

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=<your-email>@gmail.com
SMTP_PASS=<your-gmail-app-password>
SMTP_FROM="Ecommerce <no-reply@ecommerce.com>"
EMAIL_FROM="Ecommerce API <your-email@gmail.com>"
EMAIL_TEMPLATES_PATH=src/module/email/templates

# Google OAuth
GOOGLE_CLIENT_ID=<your-google-client-id>
GOOGLE_CLIENT_SECRET=<your-google-client-secret>
GOOGLE_REDIRECT_URI=https://<your-api>.railway.app/api/v1/auth/google/callback

# Stripe
STRIPE_SECRET_KEY=sk_test_<your_stripe_key>
STRIPE_WEBHOOK_SECRET=whsec_<your_webhook_secret>

# Cookie
COOKIE_DOMAIN=<your-api>.railway.app
COOKIE_SECURE=true
COOKIE_HTTP_ONLY=true
COOKIE_MAX_AGE=604800000
COOKIE_PATH=/

# Rate Limiting
RATE_LIMIT_TTL=60
RATE_LIMIT_MAX=100

# Logging
LOG_LEVEL=info
LOG_FILE_MAX_SIZE=10m
LOG_FILE_MAX_FILES=5
```

> [!IMPORTANT]
> Thay thế tất cả giá trị `<...>` bằng giá trị thật. Để generate JWT secrets ngẫu nhiên:
>
> ```bash
> node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
> ```

### 3.5 Cấu hình Port & Deploy Settings

Trong service Settings:

- **Start Command:** `node apps/api/dist/main` _(Railway tự đọc từ Dockerfile CMD)_
- **Health Check Path:** `/api/v1/health` _(nếu có)_
- **Railway tự động expose port từ biến `PORT`** — đảm bảo NestJS lắng nghe `process.env.PORT || 3000`

### 3.6 Kích hoạt Auto Deploy từ nhánh develop

1. Vào service API → **Settings** → **Source**
2. Chọn **Branch:** `develop`
3. Bật **Auto Deploy:** ✅

Từ giờ, mỗi khi push lên `develop`, Railway sẽ tự động rebuild và deploy.

### 3.7 Lấy URL của API Railway

Sau khi deploy thành công:

1. Vào service → tab **Settings** → **Networking**
2. Click **Generate Domain**
3. Copy URL dạng `https://your-api-xxxx.railway.app`
4. **Lưu lại URL này** — sẽ dùng cho frontend

---

## 4. Deploy Frontend (Storefront) lên Vercel

### 4.1 Import project lên Vercel

1. Truy cập [vercel.com](https://vercel.com) → **Login with GitHub**
2. Click **Add New** → **Project**
3. **Import** repository `ecommerce-base`

### 4.2 Cấu hình Vercel cho Storefront

Trong trang cấu hình project:

| Setting              | Giá trị                                          |
| -------------------- | ------------------------------------------------ |
| **Project Name**     | `ecommerce-main-staging`                         |
| **Framework Preset** | `Next.js`                                        |
| **Root Directory**   | `apps/main`                                      |
| **Build Command**    | `cd ../.. && pnpm run build --filter=@repo/main` |
| **Output Directory** | `.next` _(để mặc định)_                          |
| **Install Command**  | `cd ../.. && pnpm install --frozen-lockfile`     |

> [!NOTE]
> Vì đây là monorepo, Vercel cần build từ root để resolve workspace packages. Root Directory trỏ vào `apps/main` nhưng build command chạy từ root.

**Cách đơn giản hơn với `vercel.json`:**

Tạo file `apps/main/vercel.json`:

```json
{
  "installCommand": "cd ../.. && pnpm install --frozen-lockfile",
  "buildCommand": "cd ../.. && pnpm run build --filter=@repo/main",
  "outputDirectory": ".next",
  "framework": "nextjs"
}
```

```bash
# Commit file này
git add apps/main/vercel.json
git commit -m "chore: add vercel.json for main storefront deployment"
git push origin develop
```

### 4.3 Thêm Environment Variables cho Storefront

Trong Vercel project → **Settings** → **Environment Variables**:

```env
# Chọn Environment: Preview & Production

NEXT_PUBLIC_API_URL=https://<your-api>.railway.app/api/v1
NEXT_ASSET_API_URL=https://<your-api>.railway.app/uploads/public/

# Stripe (public key)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_<your_stripe_publishable_key>
```

> [!IMPORTANT]
> Biến `NEXT_PUBLIC_*` sẽ được expose ra browser. Không bao giờ đặt secret keys vào biến `NEXT_PUBLIC_*`.

### 4.4 Cấu hình nhánh deploy

- Vào **Settings** → **Git**
- **Production Branch:** `develop` _(hoặc tạo Vercel Preview cho develop, Production cho main)_

**Recommended setup:**

- `develop` → Vercel **Preview** deployment (staging)
- `main` → Vercel **Production** deployment

### 4.5 Cập nhật `next.config.js` cho staging domain

Thêm Railway domain vào `apps/main/next.config.js`:

```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      // ... existing patterns ...
      {
        protocol: 'https',
        hostname: '<your-api-xxxx>.railway.app', // ← Thêm domain Railway
      },
    ],
  },
};

export default nextConfig;
```

```bash
git add apps/main/next.config.js
git commit -m "feat: add railway domain to Next.js image patterns for staging"
git push origin develop
```

---

## 5. Deploy Admin Panel lên Vercel

Thực hiện tương tự như Storefront, nhưng:

### 5.1 Import project mới

Trên Vercel → **Add New Project** → chọn **cùng repository** `ecommerce-base`

### 5.2 Cấu hình Admin project

| Setting              | Giá trị                   |
| -------------------- | ------------------------- |
| **Project Name**     | `ecommerce-admin-staging` |
| **Framework Preset** | `Next.js`                 |
| **Root Directory**   | `apps/admin`              |

Tạo `apps/admin/vercel.json`:

```json
{
  "installCommand": "cd ../.. && pnpm install --frozen-lockfile",
  "buildCommand": "cd ../.. && pnpm run build --filter=@repo/admin",
  "outputDirectory": ".next",
  "framework": "nextjs"
}
```

```bash
git add apps/admin/vercel.json
git commit -m "chore: add vercel.json for admin panel deployment"
git push origin develop
```

### 5.3 Environment Variables cho Admin

```env
NEXT_PUBLIC_API_URL=https://<your-api>.railway.app/api/v1
NEXT_ASSET_API_URL=https://<your-api>.railway.app/uploads/public/
```

### 5.4 Cập nhật `apps/admin/next.config.js`

```js
const nextConfig = {
  images: {
    unoptimized: true,
    domains: ['localhost', '127.0.0.1', '<your-api-xxxx>.railway.app'], // ← Thêm
    remotePatterns: [
      // ... existing ...
      {
        protocol: 'https',
        hostname: '<your-api-xxxx>.railway.app',
      },
    ],
  },
};
```

---

## 6. Cấu hình biến môi trường staging

### 6.1 Cập nhật CORS trên Railway API

Sau khi có URL của cả 3 services, quay lại Railway → API service → **Variables**, cập nhật:

```env
FRONTEND_URL=https://ecommerce-main-staging.vercel.app
ADMIN_URL=https://ecommerce-admin-staging.vercel.app
BACKEND_URL=https://<your-api>.railway.app
CORS_ORIGINS=https://ecommerce-main-staging.vercel.app,https://ecommerce-admin-staging.vercel.app
COOKIE_DOMAIN=.railway.app
```

### 6.2 Cập nhật Google OAuth Redirect URI

Trong [Google Cloud Console](https://console.cloud.google.com):

1. Vào **APIs & Services** → **Credentials** → **OAuth 2.0 Client IDs**
2. Thêm **Authorized redirect URIs**:
   ```
   https://<your-api>.railway.app/api/v1/auth/google/callback
   ```

### 6.3 Cập nhật Stripe Webhook

Trong [Stripe Dashboard](https://dashboard.stripe.com) → **Webhooks**:

1. **Add Endpoint:** `https://<your-api>.railway.app/api/v1/stripe/webhook`
2. Select events: `payment_intent.succeeded`, `payment_intent.payment_failed`, etc.
3. Copy **Signing Secret** → cập nhật `STRIPE_WEBHOOK_SECRET` trên Railway

---

## 7. Chạy Database Migrations

Sau khi Railway deploy xong và DB đã sẵn sàng:

### 7.1 Cách 1: Dùng Railway CLI (khuyến nghị)

```bash
# Cài Railway CLI
npm install -g @railway/cli

# Login
railway login

# Link đến project
railway link

# Chạy migration trong container Railway
railway run --service=api npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma
```

### 7.2 Cách 2: Thêm migration vào Dockerfile CMD

Sửa CMD trong Dockerfile:

```dockerfile
# Thay dòng CMD cuối bằng:
CMD ["sh", "-c", "npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma && node apps/api/dist/main"]
```

```bash
git add Dockerfile  # (file ở root)
git commit -m "chore: run prisma migrate on startup for Railway"
git push origin develop
```

> [!WARNING]
> Cách 2 sẽ chạy migration mỗi lần container khởi động. Đây là acceptable cho staging nhưng cần cân nhắc cho production.

### 7.3 Seed dữ liệu (nếu cần)

```bash
# Qua Railway CLI
railway run --service=api npx ts-node apps/api/prisma/seed.ts
```

---

## 8. Kiểm tra sau khi deploy

### 8.1 Kiểm tra Backend

```bash
# Health check
curl https://<your-api>.railway.app/api/v1/health

# Swagger docs
open https://<your-api>.railway.app/api/v1/docs
```

### 8.2 Checklist tổng thể

- [ ] **API** trả về `200 OK` tại health check endpoint
- [ ] **Storefront** load được trang chủ, không có lỗi console
- [ ] **Admin Panel** load được, đăng nhập thành công
- [ ] **CORS** không có lỗi cross-origin trong browser
- [ ] **Cookie** được set đúng domain sau khi đăng nhập
- [ ] **Stripe** webhook nhận được events (kiểm tra Stripe Dashboard)
- [ ] **Google OAuth** redirect về đúng URL
- [ ] **Database** migrations đã chạy thành công
- [ ] **Images** load được từ Railway CDN URL

### 8.3 Theo dõi logs

**Railway:**

```bash
railway logs --service=api --tail
```

Hoặc vào Railway Dashboard → service → tab **Logs**

**Vercel:**

- Vào project → **Deployments** → chọn deployment mới nhất → **View Logs**

---

## 9. Các lỗi thường gặp & cách xử lý

### ❌ `Cannot find module '@repo/shared'`

**Nguyên nhân:** Vercel không install workspace packages.

**Xử lý:** Đảm bảo `vercel.json` có `installCommand` chạy từ root (`cd ../..`).

---

### ❌ `CORS policy error` trên browser

**Nguyên nhân:** `CORS_ORIGINS` chưa chứa URL của Vercel.

**Xử lý:** Cập nhật biến `CORS_ORIGINS` trên Railway, thêm đầy đủ URL Vercel (cả storefront lẫn admin).

---

### ❌ `PrismaClientInitializationError: Can't reach database server`

**Nguyên nhân:** `DATABASE_URL` sai hoặc Railway PostgreSQL chưa sẵn sàng.

**Xử lý:** Kiểm tra lại `DATABASE_URL` trong Railway Variables. Railway PostgreSQL URL có dạng:

```
postgresql://postgres:<password>@<host>.railway.internal:5432/<db>
```

---

### ❌ Railway build timeout

**Nguyên nhân:** Docker build quá lâu do monorepo lớn.

**Xử lý:** Kiểm tra `.dockerignore` đã loại `node_modules`, `.next`, `dist`.

---

### ❌ Vercel build fails: "Command not found: pnpm"

**Xử lý:** Thêm `ENABLE_EXPERIMENTAL_COREPACK=1` vào Vercel environment variables, hoặc dùng `npm install -g pnpm && pnpm install` trong install command.

---

### ❌ Cookie không được set (cross-domain)

**Nguyên nhân:** Vercel và Railway ở khác domain, cookie `SameSite=Strict` sẽ bị chặn.

**Xử lý:** Đặt cookie config trên Railway:

```env
COOKIE_SECURE=true
COOKIE_SAME_SITE=none
```

Và trong NestJS cookie config: `sameSite: 'none', secure: true`.

---

## Tổng hợp URLs sau khi deploy

| Service               | URL                                          |
| --------------------- | -------------------------------------------- |
| **API Backend**       | `https://<your-api>.railway.app`             |
| **Storefront**        | `https://ecommerce-main-staging.vercel.app`  |
| **Admin Panel**       | `https://ecommerce-admin-staging.vercel.app` |
| **Swagger Docs**      | `https://<your-api>.railway.app/api/v1/docs` |
| **Railway Dashboard** | `https://railway.app/project/<project-id>`   |

---

> **Cập nhật lần cuối:** 2026-03-29  
> **Nhánh:** `develop`  
> **Môi trường:** Staging
