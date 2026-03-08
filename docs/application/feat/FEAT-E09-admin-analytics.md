# [Feature] FEAT-E09: Admin Dashboard - Analytics

## Goal

Thiết lập hệ thống báo cáo và phân tích dữ liệu chuyên sâu dành cho quản trị viên. Feature này cung cấp cái nhìn tổng quát và chi tiết về hiệu suất kinh doanh, bao gồm doanh thu, lưu lượng khách hàng và hiệu quả của các dòng sản phẩm thông qua biểu đồ trực quan và các chỉ số KPI.

---

## Tại sao cần Feature này?

```
┌────────────────────────────────────────────────────────────────┐
│              VẤN ĐỀ KHÔNG CÓ FEATURE                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ❌ Problem 1: Quản trị viên "mù" dữ liệu                       │
│     - Phải tính toán doanh thu bằng cách đếm đơn thủ công.      │
│     - Impact: Ra quyết định kinh doanh thiếu cơ sở, chậm trễ.    │
│                                                                │
│  ❌ Problem 2: Không biết sản phẩm nào đang bán chạy            │
│     - Khó khăn trong việc lên kế hoạch nhập hàng/khuyến mãi.    │
│     - Impact: Tồn kho hàng khó bán, thiếu hàng sản phẩm hot.    │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│               GIẢI PHÁP: FEATURE FEAT-E09                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ✅ Solution 1: Dashboard KPI Real-time (Revenue, Orders...).  │
│  ✅ Solution 2: Biểu đồ tăng trưởng (Recharts integration).    │
│  ✅ Solution 3: Báo cáo Top Products & Categories.             │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Scope

- **Bao gồm:**
  - KPI Overview: Tổng doanh thu, tổng đơn hàng, tổng khách hàng mới.
  - Revenue Charts: Biểu đồ đường/cột theo Ngày, Tuần, Tháng.
  - Product Analytics: Danh sách sản phẩm bán chạy nhất (Top Sellers).
  - Order Status Analytics: Tỷ lệ đơn thành công vs Đơn hủy/hoàn.
  - Inventory Reports: Cảnh báo các sản phẩm sắp hết hàng (Low stock).
  - Lọc dữ liệu theo Date Range linh hoạt.

- **Không bao gồm:**
  - Dự báo doanh thu bằng AI (Phase 2).
  - Xuất dữ liệu ra Excel/PDF (Phase 2).

---

## Dependencies

- Depends on: FEAT-E01 (Products), FEAT-E03 (Orders), FEAT-E04 (Payments).
- Blocks: Không có feature nào bị block trực tiếp, đóng vai trò công cụ giám sát.

---

## Data Model

### Analytics Data Structure (Non-Persistent)

_Số liệu Analytics thường được tính toán động từ các bảng Order, User, Payment._

```typescript
interface DashboardKPI {
  totalRevenue: {
    today: number;
    thisMonth: number;
    lastMonth: number;
    growth: number; // % so với tháng trước
  };
  totalOrders: {
    new: number;
    completed: number;
    failed: number;
  };
  customerStats: {
    total: number;
    newToday: number;
    returningRate: number;
  };
  inventoryAlerts: {
    lowStockCount: number;
    outOfStockCount: number;
  };
}

interface ChartData {
  labels: string[]; // ["Mon", "Tue", ...]
  datasets: {
    label: string;
    data: number[];
  }[];
}
```

---

## API Endpoints

### Admin Endpoints (Restricted to Role: ADMIN)

| Method | Endpoint                            | Mô tả                     | Auth  |
| ------ | ----------------------------------- | ------------------------- | ----- |
| GET    | `/api/v1/admin/analytics/overview`  | Lấy các chỉ số KPI chính  | Admin |
| GET    | `/api/v1/admin/analytics/revenue`   | Dữ liệu biểu đồ doanh thu | Admin |
| GET    | `/api/v1/admin/analytics/products`  | Báo cáo top sản phẩm      | Admin |
| GET    | `/api/v1/admin/analytics/inventory` | Danh sách hàng sắp hết    | Admin |

---

## Business Logic & User Flow

### Analytics Retrieval Flow

```mermaid
sequenceDiagram
    participant Admin
    participant FE as Admin Dashboard
    participant BE as API Service
    participant Redis as Cache
    participant DB as Database

    Admin->>FE: Truy cập Dashboard
    FE->>BE: GET /admin/analytics/overview

    BE->>Redis: Kiểm tra cache (TTL 1h)
    alt Cache Hit
        Redis-->>BE: Trả về số liệu
    else Cache Miss
        BE->>DB: Aggregation query (SUM revenue, COUNT orders)
        DB-->>BE: Raw Data
        BE->>BE: Calculate Growth %
        BE->>Redis: Lưu cache
    end

    BE-->>FE: JSON Dashboard data
    FE-->>Admin: Hiển thị biểu đồ & chỉ số
```

---

## Performance Targets

### Optimization Rules

- **Pre-aggregation:** Đối với các hệ thống lớn, cần sử dụng Materialized Views hoặc bảng Summary để tránh `COUNT(*)` trên hàng triệu records Order.
- **Caching:** Các chỉ số lịch sử (tháng trước, năm trước) cần được cache vĩnh viễn hoặc TTL rất dài.
- **Lazy Loading:** Không load toàn bộ analytics cùng lúc; chia nhỏ thành các widgets load song song.

---

## Acceptance Criteria

- [ ] AC1: Doanh thu hiển thị đúng (trùng khớp với tổng tiền các đơn đã PAID).
- [ ] AC2: Biểu đồ hiển thị mượt mà, hỗ trợ hover để xem chi tiết.
- [ ] AC3: Bộ lọc thời gian (Hôm nay, 7 ngày qua, 30 ngày qua) hoạt động chính xác.
- [ ] AC4: Cảnh báo Low Stock hiển thị ngay khi số lượng sản phẩm < `minQuantity`.
- [ ] AC5: Chỉ tài khoản có quyền Admin/SuperAdmin mới truy cập được dữ liệu này.

---

## Labels

`feature` `admin` `analytics` `sprint-5` `backend` `frontend`

## Sprint

**Sprint 5** (Week 6)

## Estimated Effort

**50-60 hours**
