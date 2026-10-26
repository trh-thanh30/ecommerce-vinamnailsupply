# Triển khai production

Tài liệu này mô tả đúng quy trình CD production hiện tại của dự án
`ecommerce-base`.

## 1. Tổng quan

Workflow production nằm tại
[`.github/workflows/cd-production.yml`](.github/workflows/cd-production.yml).

Luồng triển khai hiện tại:

1. Workflow phát hiện nhóm mã nguồn thay đổi.
2. GitHub Actions chỉ build các image cần thiết.
3. Image được đẩy lên Docker Hub với tag `latest` và `sha-<commit-sha>`.
4. GitHub Actions kết nối VPS bằng SSH.
5. Workflow kiểm tra `.env` hiện có trên VPS, sau đó ghi Compose, Makefile và
   các script triển khai.
6. VPS chạy `make vps-deploy`.
7. Prisma migration chạy trước khi các container ứng dụng được cập nhật.
8. Docker Compose khởi động hoặc cập nhật các service.
9. Script chờ API vượt qua health check.
10. Các image không còn được tham chiếu sẽ được dọn bằng `docker image prune -f`.

Repo chưa có môi trường staging riêng. Workflow nhận sự kiện từ cả `main` và
`develop`; khi `ENABLE_PROD_DEPLOY=true`, hai nhánh này đều có thể deploy lên
cùng VPS production.

## 2. Docker Compose project

Stack đang chạy trên VPS có thông tin:

```text
NAME                   STATUS        CONFIG FILES
ecommerce-production   running(13)   /root/ecommerce-production/docker-compose.deploy.yml
```

Docker Compose hiện suy ra tên project `ecommerce-production` từ tên thư mục
`/root/ecommerce-production`.

Để tên project không thay đổi nếu sau này đổi thư mục hoặc cách gọi Compose,
file môi trường production nên khai báo:

```env
COMPOSE_PROJECT_NAME=ecommerce-production
```

Giá trị phải giữ nguyên là `ecommerce-production`. Không đổi sang tên khác khi
stack đang chạy vì Compose sẽ xem đó là project mới và có thể tạo network,
volume hoặc container mới.

File `/root/ecommerce-production/.env` là nguồn cấu hình production duy nhất và
được quản lý trực tiếp trên VPS. Workflow chỉ kiểm tra file tồn tại, không tạo
hoặc ghi đè nội dung. Vì vậy, hãy thêm `COMPOSE_PROJECT_NAME` trực tiếp vào file
này.

Có thể kiểm tra project hiện tại bằng:

```bash
docker compose ls

docker inspect ecommerce-api \
  --format '{{ index .Config.Labels "com.docker.compose.project" }}'
```

Kết quả mong đợi:

```text
ecommerce-production
```

Project name dùng để nhóm container, default network và named volume. Docker
images vẫn nằm chung trong image store của Docker daemon; chúng không được lưu
trong một thư mục riêng theo project.

## 3. Docker images

Workflow hiện build sáu Docker Hub image:

1. `<docker-username>/ecommerce-api`
2. `<docker-username>/ecommerce-api-migrate`
3. `<docker-username>/ecommerce-api-pdf`
4. `<docker-username>/ecommerce-api-worker`
5. `<docker-username>/ecommerce-main`
6. `<docker-username>/ecommerce-admin`

Mỗi image được đẩy với hai loại tag:

```text
latest
sha-<commit-sha>
```

File `.deploy-image-tags` trên VPS ghi lại tag đang dùng của API, storefront và
admin. Khi chỉ một nhóm mã nguồn thay đổi, workflow giữ nguyên tag đã deploy
của các nhóm còn lại.

Trước lần deploy đầu tiên, cần tạo đủ sáu repository trên Docker Hub hoặc bảo
đảm tài khoản/token có quyền tự tạo và push repository tương ứng.

## 4. Cấu hình GitHub

### Secrets bắt buộc

Cấu hình tại **GitHub repository → Settings → Secrets and variables → Actions**:

| Secret                 | Mục đích                              |
| ---------------------- | ------------------------------------- |
| `DOCKER_USERNAME`      | Tài khoản đăng nhập Docker Hub        |
| `DOCKERHUB_TOKEN`      | Docker Hub Personal Access Token      |
| `PROD_SSH_HOST`        | IP hoặc hostname của VPS              |
| `PROD_SSH_USER`        | Người dùng SSH; hiện thường là `root` |
| `PROD_SSH_PRIVATE_KEY` | Private key dùng cho GitHub Actions   |
| `PROD_SSH_PORT`        | Cổng SSH; nếu bỏ trống sẽ dùng `22`   |

Private key phải giữ nguyên đầy đủ định dạng:

```text
-----BEGIN OPENSSH PRIVATE KEY-----
...
-----END OPENSSH PRIVATE KEY-----
```

Nên dùng Docker Hub access token, không dùng mật khẩu tài khoản.

### Secrets Telegram tùy chọn

| Secret                          | Mục đích                            |
| ------------------------------- | ----------------------------------- |
| `CI_TELEGRAM_BOT_TOKEN`         | Token bot gửi kết quả CD            |
| `CI_TELEGRAM_CHAT_ID`           | Chat hoặc group nhận thông báo      |
| `CI_TELEGRAM_MESSAGE_THREAD_ID` | Topic ID nếu group dùng forum topic |

Nếu không cấu hình Telegram, bước thông báo không được ảnh hưởng đến dữ liệu
ứng dụng nhưng cần kiểm tra hành vi của action thông báo trước khi bỏ trống.

### Repository variables

Các variable dùng trực tiếp trong workflow:

| Variable                                  | Mục đích                                   |
| ----------------------------------------- | ------------------------------------------ |
| `DOCKER_USERNAME`                         | Namespace của các Docker image             |
| `ENABLE_PROD_DEPLOY`                      | Phải là `true` để cho phép deploy lên VPS  |
| `PRODUCTION_URL`                          | URL hiển thị trong GitHub Environment      |
| `PRODUCTION_NEXT_PUBLIC_API_URL`          | Public API URL được build vào frontend     |
| `PRODUCTION_NEXT_PUBLIC_SITE_URL`         | URL storefront                             |
| `PRODUCTION_NEXT_PUBLIC_STOREFRONT_URL`   | Storefront URL dùng trong admin            |
| `PRODUCTION_ASSET_HOST`                   | Host public của asset/MinIO                |
| `PRODUCTION_STRIPE_PUBLIC_KEY`            | Stripe publishable key                     |
| `NEXT_PUBLIC_PAYMENT_DISABLED`            | Bật/tắt thanh toán ở frontend              |
| `PRODUCTION_NEXT_PUBLIC_SENTRY_DSN_MAIN`  | Sentry DSN của storefront                  |
| `PRODUCTION_NEXT_PUBLIC_SENTRY_DSN_ADMIN` | Sentry DSN của admin                       |
| `PRODUCTION_NEXT_PUBLIC_GA_ID`            | Google Analytics ID                        |
| `CI_TELEGRAM_MODE`                        | Chế độ thông báo Telegram, mặc định `text` |

`DOCKER_USERNAME` hiện được dùng ở cả Secrets và Variables. Hai giá trị phải
trùng nhau.

Ví dụ các variable tối thiểu:

```text
DOCKER_USERNAME=your-dockerhub-user
ENABLE_PROD_DEPLOY=true
PRODUCTION_URL=https://example.com
PRODUCTION_NEXT_PUBLIC_API_URL=https://api.example.com/api/v1
PRODUCTION_NEXT_PUBLIC_SITE_URL=https://example.com
PRODUCTION_NEXT_PUBLIC_STOREFRONT_URL=https://example.com
PRODUCTION_ASSET_HOST=assets.example.com
PRODUCTION_STRIPE_PUBLIC_KEY=pk_live_xxxxxxxxx
NEXT_PUBLIC_PAYMENT_DISABLED=false
```

## 5. Chuẩn bị VPS

VPS cần có:

1. Ubuntu LTS hoặc hệ điều hành Linux tương thích.
2. Docker Engine.
3. Docker Compose plugin.
4. `make`.
5. `curl` hoặc `wget` cho health check.
6. Quyền SSH bằng key.
7. Traefik global đang hoạt động.

Cài các thành phần cơ bản trên Ubuntu:

```bash
apt update
apt install -y ca-certificates curl gnupg ufw git make
curl -fsSL https://get.docker.com | sh

docker --version
docker compose version
make --version
```

Nếu dùng UFW:

```bash
ufw allow OpenSSH
ufw allow 80
ufw allow 443
ufw enable
```

Database, Redis, MinIO Console, Grafana và API health port chỉ bind vào
`127.0.0.1` hoặc không publish ra host. Không cần mở các cổng này ra Internet.

## 6. Thiết lập SSH cho GitHub Actions

Tạo key riêng cho deployment trên máy quản trị:

```bash
ssh-keygen -t ed25519 -C "github-actions-deploy"
```

Thêm public key vào VPS:

```bash
mkdir -p /root/.ssh
chmod 700 /root/.ssh
printf '%s\n' 'ssh-ed25519 AAAA... github-actions-deploy' \
  >> /root/.ssh/authorized_keys
chmod 600 /root/.ssh/authorized_keys
```

Kiểm tra từ máy quản trị:

```bash
ssh -i ~/.ssh/id_ed25519 root@<vps-ip>
```

Nếu lệnh vẫn hỏi mật khẩu của `root`, cần sửa SSH key authentication trước khi
chạy workflow.

## 7. File môi trường production

Dùng [`.env.example`](.env.example) làm mẫu và tạo file production trực tiếp tại
`/root/ecommerce-production/.env` trên VPS. Không commit secret thật vào Git.

Phần đầu file nên có:

```env
NODE_ENV=production
TZ=Asia/Ho_Chi_Minh
COMPOSE_PROJECT_NAME=ecommerce-production
STOREFRONT_REVALIDATION_SECRET=replace-with-a-random-secret-of-at-least-32-characters
```

Các nhóm biến quan trọng:

- Database: `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SCHEMA`.
- Redis: `REDIS_PASSWORD`.
- MinIO: root credentials, access credentials, bucket names và public host.
- Routing: storefront, API, admin và asset host.
- Traefik: container name, network, HTTPS entrypoint và certificate resolver.
- Auth: JWT secrets, invoice token secret và cookie settings.
- Cache: `STOREFRONT_REVALIDATION_SECRET` ngẫu nhiên, tối thiểu 32 ký tự và
  giống nhau trong API/storefront runtime.
- Email, Stripe, Sentry và các tích hợp production khác.
- Grafana, log rotation và backup nếu các tính năng này được sử dụng.

Khi chạy trong Compose, API và worker dùng hostname nội bộ:

```env
DB_HOST=db
DB_PORT=5432
REDIS_HOST=redis
REDIS_PORT=6379
```

Compose tự thiết lập lại các giá trị kết nối quan trọng cho container. Không
dùng IP container vì IP có thể thay đổi khi recreate.

Production nên cấu hình cookie:

```env
COOKIE_DOMAIN=.example.com
COOKIE_SECURE=true
COOKIE_HTTP_ONLY=true
COOKIE_SAME_SITE=lax
COOKIE_PARTITIONED=false
COOKIE_PATH=/
```

Routing và Traefik:

```env
TRAEFIK_CONTAINER_NAME=traefik-xivy-traefik-1
TRAEFIK_DOCKER_NETWORK=ecommerce-proxy
TRAEFIK_HTTPS_ENTRYPOINT=websecure
TRAEFIK_CERT_RESOLVER=letsencrypt

STOREFRONT_HOST=example.com
STOREFRONT_WWW_HOST=www.example.com
API_HOST=api.example.com
ADMIN_HOST=admin.example.com
MINIO_PUBLIC_HOST=assets.example.com
```

Sau khi hoàn thiện, đặt file tại:

```text
/root/ecommerce-production/.env
```

Giới hạn quyền đọc file và xác nhận file không rỗng:

```bash
chmod 600 /root/ecommerce-production/.env
test -s /root/ecommerce-production/.env
```

Workflow deploy sẽ dừng với lỗi rõ ràng nếu file thiếu hoặc rỗng, nhưng sẽ không
thay đổi nội dung file.

## 8. Docker Compose và cách ly tài nguyên

File production là
[`docker-compose.deploy.yml`](docker-compose.deploy.yml).

Stack dùng các container name có tiền tố `ecommerce-`, vì vậy không trùng với
project warranty nếu project kia dùng tên riêng.

Các port host đáng chú ý:

| Thành phần       | Binding production             |
| ---------------- | ------------------------------ |
| PostgreSQL       | `127.0.0.1:5432:5432`          |
| API health/local | `127.0.0.1:3000:3000`          |
| MinIO Console    | `127.0.0.1:9001:9001` mặc định |
| Grafana          | `127.0.0.1:3003:3000` mặc định |

Redis không publish host port. Storefront, admin và MinIO object API được
Traefik truy cập qua Docker network.

Named volume được Compose gắn với project `ecommerce-production`, ví dụ:

```text
ecommerce-production_postgres_data
ecommerce-production_redis_data
ecommerce-production_minio_data
```

Default network cũng thuộc project. Network proxy có tên cố định
`ecommerce-proxy` để Traefik global kết nối tới các service public.

Không chạy `docker compose down -v` trên production nếu chưa có backup đã kiểm
tra, vì tùy chọn `-v` xóa named volume chứa database và dữ liệu dịch vụ.

## 9. Traefik global

Compose ecommerce không tạo Traefik riêng. Nó dùng Traefik global đang chạy
trên VPS, hiện được nhận diện là project `traefik-xivy`.

Kiểm tra:

```bash
docker ps --filter ancestor=traefik \
  --format "table {{.Names}}\t{{.Image}}\t{{.Ports}}\t{{.Networks}}"

docker inspect traefik-xivy-traefik-1 \
  --format 'Command={{json .Config.Cmd}}'
```

Trước lần deploy đầu tiên hoặc sau khi thay đổi Traefik:

1. Xác nhận container Traefik đang chạy.
2. Xác nhận HTTPS entrypoint và certificate resolver.
3. Đặt đúng `TRAEFIK_CONTAINER_NAME`.
4. Đặt `TRAEFIK_DOCKER_NETWORK=ecommerce-proxy`.
5. Kiểm tra DNS của storefront, API, admin và asset host.
6. Không chạy `down` project Traefik khi deploy ecommerce.

Script deploy sẽ dừng sớm nếu container khai báo trong
`TRAEFIK_CONTAINER_NAME` không tồn tại hoặc không ở trạng thái running.

## 10. Luồng GitHub Actions production

Workflow tự chạy khi push lên:

```text
main
develop
```

Cũng có thể chạy thủ công bằng `workflow_dispatch`, nhưng job deploy chỉ chạy
khi ref là `main` hoặc `develop`.

Deployment lên VPS còn yêu cầu:

```text
ENABLE_PROD_DEPLOY=true
```

Nếu chỉ tài liệu hoặc file không liên quan thay đổi, `detect_changes` có thể
đánh dấu không cần deploy.

Workflow giữ nguyên `.env` hiện có và ghi các file sau vào
`/root/ecommerce-production`:

```text
docker-compose.deploy.yml
Makefile
scripts/vps-deploy-safe.sh
scripts/backup-production.sh
scripts/migrate-storage-to-minio.sh
infra/observability/
```

Sau đó workflow:

1. Đăng nhập Docker Hub.
2. Chọn SHA tag mới cho nhóm service đã thay đổi.
3. Giữ tag cũ cho nhóm không thay đổi.
4. Chạy `make vps-deploy`.
5. Chỉ cập nhật `.deploy-image-tags` sau khi deploy thành công.
6. Chạy `make vps-prune`.

Workflow không clone toàn bộ repo vào VPS và không tải file từ
`raw.githubusercontent.com`.

## 11. Quy trình deploy an toàn

`make vps-deploy` gọi
[`scripts/vps-deploy-safe.sh`](scripts/vps-deploy-safe.sh).

Script thực hiện:

1. Kiểm tra file `.env`.
2. Kiểm tra Traefik và các biến MinIO bắt buộc.
3. Pull các image production.
4. Migrate dữ liệu storage cũ sang MinIO nếu cần.
5. Chạy `prisma migrate deploy` bằng service `migration`.
6. Chạy `docker compose up -d --remove-orphans`.
7. Chờ `http://127.0.0.1:3000/health/live`.
8. In trạng thái service khi thành công.
9. In log liên quan và trả lỗi nếu deploy hoặc health check thất bại.

Migration chạy trước khi recreate app container để tránh ứng dụng mới khởi
động trên schema cũ.

Deploy không chạy `down` toàn bộ stack trước. Với một backend replica vẫn có
thể có khoảng reconnect ngắn khi container được recreate. Muốn gần zero
downtime cần nhiều replica hoặc chiến lược blue-green.

## 12. Các lệnh vận hành trên VPS

Chuyển vào đúng thư mục:

```bash
cd /root/ecommerce-production
```

Triển khai:

```bash
make vps-deploy
```

Xem trạng thái và image đã resolve:

```bash
make vps-status
```

Xem log health của các ứng dụng chính:

```bash
make vps-health
```

Theo dõi log một service:

```bash
make vps-logs SERVICE=backend
make vps-logs SERVICE=storefront
make vps-logs SERVICE=admin
```

Mở shell trong container:

```bash
make vps-shell SERVICE=backend
```

Chạy migration hoặc seed thủ công:

```bash
make vps-migrate
make vps-seed
```

Chỉ chạy seed khi chắc chắn dữ liệu seed phù hợp với production.

Backup thủ công:

```bash
make vps-backup
```

Không chạy `vps-migrate-reset`, `down -v` hoặc các lệnh recreate database trên
production nếu chưa xác nhận rõ tác động và có backup khôi phục được.

## 13. Dữ liệu storage cũ

Production bắt buộc dùng MinIO cho public, private và temporary storage.

Trong lần deploy đầu sau khi chuyển sang MinIO, script kiểm tra các thư mục:

```text
storage/public
storage/private
storage/temp
storage/imports
storage/category-imports
```

Nếu có dữ liệu và chưa có marker `.minio-storage-migration-complete`, script sẽ
mirror dữ liệu vào các bucket MinIO rồi tạo marker.

Chỉ archive hoặc xóa thư mục storage cũ sau khi xác nhận object đã tồn tại đầy
đủ trong MinIO và có bản backup phù hợp.

## 14. Kiểm tra và xử lý sự cố

Kiểm tra Compose project:

```bash
docker compose ls
docker compose -f /root/ecommerce-production/docker-compose.deploy.yml \
  --env-file /root/ecommerce-production/.env ps
```

Kiểm tra cấu hình đã resolve:

```bash
cd /root/ecommerce-production
DEPLOY_RUNTIME_ENV_FILE=.env \
  docker compose --env-file .env -f docker-compose.deploy.yml config --quiet
```

Kiểm tra API local trên VPS:

```bash
curl -fsS http://127.0.0.1:3000/health/live
```

Kiểm tra container và port:

```bash
docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
```

Kiểm tra các image đang dùng:

```bash
cd /root/ecommerce-production
make vps-status
```

Nếu deploy lỗi:

1. Xem job `Deploy to Production VPS` trên GitHub Actions.
2. Chạy `make vps-status`.
3. Xem `make vps-health`.
4. Xem log service lỗi bằng `make vps-logs SERVICE=<service>`.
5. Xác nhận Traefik đang running.
6. Xác nhận Docker Hub token còn hiệu lực.
7. Xác nhận `.env` chứa đủ biến bắt buộc.

## 15. Checklist triển khai lần đầu

1. Tạo đủ sáu Docker Hub repositories.
2. Cấu hình GitHub Secrets.
3. Cấu hình GitHub Variables.
4. Tạo file production từ `.env.example`.
5. Thêm `COMPOSE_PROJECT_NAME=ecommerce-production`.
6. Tạo `/root/ecommerce-production/.env` trên VPS và đặt quyền `600`.
7. Cấu hình SSH key cho VPS.
8. Cài Docker, Compose plugin, `make` và `curl`.
9. Xác nhận Traefik global đang chạy.
10. Xác nhận DNS trỏ đúng VPS.
11. Xác nhận `ENABLE_PROD_DEPLOY=true` khi sẵn sàng.
12. Push lên `main` hoặc `develop`, hoặc chạy workflow thủ công.
13. Xác nhận build và push image thành công.
14. Xác nhận job deploy thành công.
15. Chạy `docker compose ls`.
16. Chạy `make vps-status` và `make vps-health`.
17. Kiểm tra storefront, API, admin và asset domain qua HTTPS.
18. Chỉ seed dữ liệu khi đã xác nhận rõ nhu cầu production.
