# Load Testing với k6

Benchmark này tập trung vào các endpoint public của backend ecommerce:

- `GET /health/live`
- `GET /api/v1/products`
- `GET /api/v1/products?q=...`
- `GET /api/v1/categories`
- `GET /api/v1/categories/tree`
- `GET /api/v1/brand`
- `GET /api/v1/brand/stats`

Mặc định script chạy với `BASE_URL=http://localhost:3000`, đúng với port backend API trong README root. Nếu muốn test storefront hoặc production, truyền `BASE_URL` từ command line.

`pnpm benchmark:load` được cấu hình ở mức 100 VUs để phù hợp với máy dev local. Mức 500/1000 VUs vẫn có command riêng, nên chỉ chạy khi backend, PostgreSQL và Redis có đủ tài nguyên.

## Cài đặt k6

### Linux

```bash
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

### macOS

```bash
brew install k6
```

### Windows

```powershell
choco install k6
```

## Chuẩn bị backend

Chạy database/redis và backend trước khi benchmark:

```bash
pnpm infra:up:dev
pnpm dev:api
```

Kiểm tra API:

```bash
curl http://localhost:3000/health/live
```

## Các loại test

### 1. Smoke Test

Test với tải nhẹ để đảm bảo hệ thống và script k6 hoạt động.

```bash
pnpm benchmark:smoke
```

Hoặc chạy trực tiếp:

```bash
k6 run benchmarks/k6/smoke-test.js
```

### 2. Load Test

Mặc định script `load-test.js` dùng `VUS=100`. Có thể tăng dần lên 500 hoặc 1000 virtual users bằng script riêng.

```bash
# Local backend API, mức an toàn cho máy dev
pnpm benchmark:load

# Các mức tải có sẵn
k6 run --env BASE_URL=http://localhost:3000 --env VUS=100 benchmarks/k6/load-test.js
k6 run --env BASE_URL=http://localhost:3000 --env VUS=500 benchmarks/k6/load-test.js
k6 run --env BASE_URL=http://localhost:3000 --env VUS=1000 benchmarks/k6/load-test.js

# Hoặc dùng npm scripts
pnpm benchmark:load:100
pnpm benchmark:load:500
pnpm benchmark:load:1000

# Local với số user tuỳ chỉnh
k6 run --env BASE_URL=http://localhost:3000 --env VUS=250 benchmarks/k6/load-test.js

# Production
k6 run --env BASE_URL=https://hcpl.ssit.company --env VUS=1000 benchmarks/k6/load-test.js
```

### 3. Stress Test

Tăng dần tải để tìm điểm giới hạn.

```bash
pnpm benchmark:stress
```

### 4. Spike Test

Mô phỏng traffic đột ngột tăng cao.

```bash
pnpm benchmark:spike
```

## Biến môi trường

| Biến         | Mặc định                      | Mô tả                                    |
| ------------ | ----------------------------- | ---------------------------------------- |
| `BASE_URL`   | `http://localhost:3000`       | Origin của backend API                   |
| `API_PREFIX` | `/api/v1`                     | Prefix API của NestJS                    |
| `VUS`        | `100`                         | Số virtual users mục tiêu                |
| `WARMUP_VUS` | 20% của `VUS`, tối thiểu `10` | Số virtual users trong giai đoạn warm-up |

## Đọc kết quả

### Metrics quan trọng

| Metric                    | Ý nghĩa                       | Mục tiêu          |
| ------------------------- | ----------------------------- | ----------------- |
| `http_req_duration (p95)` | 95% requests hoàn thành trong | < 1000ms          |
| `http_req_duration (p99)` | 99% requests hoàn thành trong | < 2000ms          |
| `http_req_failed`         | Tỷ lệ request lỗi             | < 5%              |
| `http_reqs`               | Số request/giây               | Càng cao càng tốt |
| `vus`                     | Số virtual users đồng thời    | Theo `VUS`        |

### Ví dụ output

```text
checks.........................: 98.50% 9850 out of 10000
data_received..................: 45 MB 150 kB/s
data_sent......................: 1.2 MB 4.0 kB/s
http_req_duration..............: avg=450ms p(95)=850ms p(99)=1200ms
http_req_failed................: 1.50%
http_reqs......................: 10000 33.33/s
vus............................: 1000 min=0 max=1000
```

## So sánh kết quả

Lưu output vào `benchmarks/k6/results`. Thư mục này được git ignore, chỉ giữ file `.gitkeep`.

```bash
k6 run --env BASE_URL=http://localhost:3000 --env VUS=100 benchmarks/k6/load-test.js > benchmarks/k6/results/baseline.txt
k6 run --env BASE_URL=http://localhost:3000 --env VUS=100 benchmarks/k6/load-test.js > benchmarks/k6/results/phase1.txt
k6 run --env BASE_URL=http://localhost:3000 --env VUS=100 benchmarks/k6/load-test.js > benchmarks/k6/results/phase2.txt
```

Nếu cần output JSON để xử lý sau:

```bash
k6 run --summary-export benchmarks/k6/results/baseline.json benchmarks/k6/load-test.js
```

## Monitoring trong quá trình test

### 1. Docker stats

```bash
docker stats
```

### 2. PostgreSQL connections

Container dev trong repo đang tên `ecommerce-db`.

```bash
docker exec -it ecommerce-db psql -U ecommerce_user -d ecommerce_db -c "SELECT count(*) FROM pg_stat_activity;"
```

Nếu dùng compose deploy/production, thay container/user/database theo file env tương ứng.

### 3. Redis memory

Container dev trong repo đang tên `ecommerce-redis`.

```bash
docker exec -it ecommerce-redis redis-cli -a "${REDIS_PASSWORD:-redis_password_123}" INFO memory
```

## Tips

1. Chạy smoke test trước để đảm bảo backend và script k6 đang đúng.
2. Tăng dần tải: bắt đầu với `VUS=100`, sau đó `VUS=500`, rồi mới `VUS=1000`.
3. Monitor CPU, RAM, DB connections và Redis memory trong quá trình test.
4. Chạy ít nhất 3 lần để lấy kết quả trung bình.
5. Test trên môi trường gần production nhất có thể.
6. Không nên bắn load 1000 VUs vào production nếu chưa có lịch test và giới hạn rủi ro rõ ràng.

## Troubleshooting

### Error: connection reset by peer hoặc i/o timeout

Backend đã đóng connection hoặc không kịp nhận connection mới khi tải tăng. Với script này, 1000 VUs có thể tạo ra nhiều request đồng thời vì mỗi VU gọi nhiều endpoint catalog trong một vòng lặp.

- Dừng test hiện tại bằng `Ctrl+C`.
- Chạy lại theo thứ tự: `pnpm benchmark:smoke`, `pnpm benchmark:load:100`, rồi mới tăng lên `pnpm benchmark:load:500`.
- Theo dõi `docker stats`, log backend, PostgreSQL connections và Redis memory.
- Nếu đang chạy NestJS bằng `start:dev`, build và chạy production mode sẽ cho kết quả sát thực tế hơn.
- Chỉ chạy `pnpm benchmark:load:1000` khi máy/môi trường test đủ CPU, RAM, DB connections và file descriptors.

### Error: connection refused

- Kiểm tra backend đang chạy.
- Kiểm tra `BASE_URL` đúng port backend chưa. Backend local mặc định là `http://localhost:3000`.

### Error: too many open files

```bash
ulimit -n 10000
```

### High error rate (>10%)

- Kiểm tra logs backend.
- Kiểm tra database connections.
- Giảm `VUS`.
- Chạy lại smoke test để tách lỗi script/config với lỗi tải cao.
