# Tài liệu Tổng quan Dự án - Nền tảng Thương mại Điện tử

> **Version:** 1.0  
> **Ngày cập nhật:** 08/03/2026  
> **Nguồn:** Phân tích Feature Breakdown (E-Commerce Platform)

---

## 1. Tổng quan Dự án (Project Overview)

### 1.1 Mục tiêu

Xây dựng **nền tảng thương mại điện tử hoàn chỉnh** với tích hợp thanh toán **Stripe**, cho phép:

- **Khách hàng:** Duyệt sản phẩm, mua hàng, thanh toán trực tuyến, theo dõi đơn hàng
- **Quản trị viên:** Quản lý sản phẩm, đơn hàng, khách hàng, doanh thu qua Admin Dashboard
- **Hệ thống:** Lưu trữ tập trung trong PostgreSQL, xử lý thanh toán thông qua Stripe API

### 1.2 Giá trị cốt lõi

- **Thanh toán An toàn:** Tích hợp Stripe với tuân thủ PCI DSS
- **Quản lý Hiệu quả:** Admin dashboard đầy đủ chức năng
- **Có thể mở rộng:** Hỗ trợ 1000+ người dùng đồng thời
- **Trải nghiệm Tốt:** UI/UX thân thiện, checkout < 30 giây

### 1.3 Phạm vi MVP (Giai đoạn 1)

Bao gồm **13 tính năng chính, 80+ API endpoints**, chia thành các module:

1. **Danh mục Sản phẩm** (với biến thể & tồn kho)
2. **Giỏ hàng** (quản lý sản phẩm, mã giảm, phí vận chuyển)
3. **Checkout & Đơn hàng** (địa chỉ, tạo đơn)
4. **Thanh toán Stripe** (Payment Intent, webhook, hoàn tiền)
5. **Quản lý Đơn hàng** (khách hàng view)
6. **Tài khoản Khách hàng** (hồ sơ, địa chỉ, mật khẩu)
7. **Đánh giá & Xếp hạng**
8. **Khuyến mãi** (mã giảm, combo)
9. **Admin Analytics** (KPI, báo cáo bán hàng)
10. **Admin Sản phẩm** (CRUD, tồn kho)
11. **Admin Đơn hàng** (quản lý, xử lý hoàn tiền)
12. **Admin Khách hàng** (danh sách, phân tích)
13. **Admin Cài đặt** (config, email templates)

---

## 2. Đối tượng Người dùng (User Personas)

### 2.1 Khách hàng (Shopper)

- **Mô tả:** Người dùng mua sắm trên nền tảng TMĐT
- **Hành động chính:**
  - Duyệt danh sách sản phẩm, lọc theo danh mục/giá
  - Xem chi tiết sản phẩm, chọn biến thể (màu, size)
  - Thêm vào giỏ hàng, áp dụng mã giảm giá
  - Thực hiện thanh toán qua Stripe
  - Theo dõi trạng thái đơn hàng
  - Viết đánh giá & xếp hạng sản phẩm

### 2.2 Quản trị Sản phẩm (Product Admin)

- **Mô tả:** Cán bộ quản lý sản phẩm
- **Hành động chính:**
  - Thêm/sửa/xoá sản phẩm
  - Quản lý biến thể (màu, size, giá)
  - Cập nhật tồn kho, xem lịch sử
  - Quản lý danh mục, thương hiệu, tag

### 2.3 Quản trị Đơn hàng (Order Admin)

- **Mô tả:** Cán bộ quản lý đơn hàng & vận chuyển
- **Hành động chính:**
  - Xem danh sách đơn hàng
  - Cập nhật trạng thái đơn (xác nhận, gửi, giao)
  - Xử lý hoàn tiền/hoàn lại hàng
  - Thêm ghi chú nội bộ

### 2.4 Quản trị Phân tích (Analytics Admin)

- **Mô tả:** Cán bộ xem báo cáo doanh thu, khách hàng
- **Hành động chính:**
  - Xem KPI dashboard (doanh thu, đơn hàng, khách mới)
  - Báo cáo theo thời gian (ngày/tháng/năm)
  - Phân tích sản phẩm bán chạy
  - Phân tích nhân khẩu học khách hàng

### 2.5 Quản trị Hệ thống (Super Admin)

- **Mô tả:** Quản trị viên cấp cao nhất
- **Hành động chính:**
  - Quản lý toàn bộ hệ thống
  - Phân quyền cho Admin khác
  - Cấu hình thanh toán (Stripe keys)
  - Email templates, shipping rules

---

## 3. Danh sách Tính năng Chi tiết (Functional Requirements)

### 3.1 Module: Danh mục Sản phẩm (PRODUCT)

#### PRODUCT-001: Hiển thị Danh sách Sản phẩm

| Thuộc tính        | Mô tả                                                         |
| ----------------- | ------------------------------------------------------------- |
| **Mô tả**         | Hiển thị danh sách sản phẩm với phân trang                    |
| **Luồng**         | Tải trang → API lấy sản phẩm → render grid 12/20/trang        |
| **Quy tắc**       | Default 12 sản phẩm/trang; hỗ trợ load thêm (infinite scroll) |
| **Định dạng**     | Ảnh + Tên + Giá + Trạng thái tồn kho                          |
| **Nguồn dữ liệu** | Product API                                                   |
| **Quyền**         | Người dân (công khai)                                         |
| **Trạng thái**    | MVP                                                           |

#### PRODUCT-002: Lọc & Tìm kiếm

| Thuộc tính     | Mô tả                                         |
| -------------- | --------------------------------------------- |
| **Mô tả**      | Tìm kiếm toàn văn bản, lọc theo danh mục/giá  |
| **Quy tắc**    | Tìm kiếm: name/description (full-text search) |
| **Lọc theo**   | Danh mục, Thương hiệu, Khoảng giá, Tag        |
| **Sắp xếp**    | Mới nhất, Giá (cao→thấp), Bán chạy, Xem nhiều |
| **Trạng thái** | MVP                                           |

#### PRODUCT-003: Chi tiết Sản phẩm

| Thuộc tính     | Mô tả                                                  |
| -------------- | ------------------------------------------------------ |
| **Mô tả**      | Hiển thị chi tiết sản phẩm, ảnh, biến thể, đánh giá    |
| **Luồng**      | Click sản phẩm → trang chi tiết với ảnh gallery + info |
| **Nội dung**   | Tên, mô tả, giá gốc/khuyến mãi, ảnh, biến thể, tồn kho |
| **Biến thể**   | Chọn variant (màu, size) → cập nhật giá & tồn kho      |
| **Đánh giá**   | Hiển thị trung bình sao + số lượng review              |
| **Trạng thái** | MVP                                                    |

#### PRODUCT-004: Quản lý Sản phẩm (Admin)

| Thuộc tính      | Mô tả                                        |
| --------------- | -------------------------------------------- |
| **Mô tả**       | Admin CRUD sản phẩm: tạo, sửa, xoá, xuất bản |
| **CRUD SP**     | Thêm: tên, danh mục, giá, ảnh bắt buộc       |
| **Biến thể**    | Quản lý SKU, giá, ảnh per variant            |
| **Tồn kho**     | Cập nhật số lượng, xem lịch sử thay đổi      |
| **Status**      | ACTIVE, INACTIVE, DRAFT, ARCHIVED            |
| **Soft delete** | Giữ lịch sử mua; không xoá cứng              |
| **Trạng thái**  | MVP                                          |

---

### 3.2 Module: Giỏ hàng (CART)

#### CART-001: Thêm vào Giỏ

| Thuộc tính        | Mô tả                                              |
| ----------------- | -------------------------------------------------- |
| **Mô tả**         | Thêm sản phẩm vào giỏ hàng                         |
| **Quy tắc**       | Yêu cầu đăng nhập; kiểm tra tồn kho trước khi thêm |
| **Tồn kho kiểm**  | Số lượng yêu cầu ≤ (tồn - dự_trữ)                  |
| **Nếu trong giỏ** | Tăng số lượng (merge), không thêm mục mới          |
| **Notification**  | Toast: "Thêm thành công" hoặc thông báo lỗi        |
| **Trạng thái**    | MVP                                                |

#### CART-002: Cập nhật Số lượng

| Thuộc tính       | Mô tả                                |
| ---------------- | ------------------------------------ |
| **Mô tả**        | Thay đổi số lượng sản phẩm trong giỏ |
| **Quy tắc**      | Validate: số lượng mới ≤ có sẵn      |
| **Giới hạn max** | Không (hoặc cấu hình max/product)    |
| **Cập nhật giá** | Tính lại subtotal, discount, total   |
| **Trạng thái**   | MVP                                  |

#### CART-003: Xoá Sản phẩm

| Thuộc tính       | Mô tả                                     |
| ---------------- | ----------------------------------------- |
| **Mô tả**        | Xoá một mục khỏi giỏ hàng                 |
| **Luồng**        | Click xoá → confirm (optional) → xoá ngay |
| **Cập nhật giá** | Tính lại tổng cộng                        |
| **Trạng thái**   | MVP                                       |

#### CART-004: Áp dụng Mã giảm Giá

| Thuộc tính     | Mô tả                                               |
| -------------- | --------------------------------------------------- |
| **Mô tả**      | Nhập mã giảm giá, kiểm tra & tính discount          |
| **Quy tắc**    | Validate: hạn sử dụng, mô tả dùng tối đa, min_order |
| **Nếu hợp lệ** | Tính toán discount amount → cập nhật tổng           |
| **Nếu lỗi**    | Hiển thị thông báo lỗi rõ ràng                      |
| **Loại giảm**  | % hoặc tiền cố định                                 |
| **Trạng thái** | MVP                                                 |

#### CART-005: Tính phí Vận chuyển

| Thuộc tính       | Mô tả                                      |
| ---------------- | ------------------------------------------ |
| **Mô tả**        | Tính phí vận chuyển dựa trên địa chỉ       |
| **Quy tắc**      | Dựa trên: tỉnh/huyện/xã + tổng trọng lượng |
| **Khi thay địa** | Tính lại phí ngay                          |
| **Miễn phí**     | Nếu subtotal ≥ config threshold            |
| **Trạng thái**   | MVP                                        |

#### CART-006: Tồn tại Giỏ hàng

| Thuộc tính     | Mô tả                                       |
| -------------- | ------------------------------------------- |
| **Mô tả**      | Lưu giỏ hàng qua phiên làm việc             |
| **Lưu trữ**    | localStorage (frontend) + DB sync (backend) |
| **Sync**       | Khi đăng nhập → pull giỏ từ DB              |
| **Expiry**     | Giỏ lưu vĩnh viễn (hoặc config TTL)         |
| **Trạng thái** | MVP                                         |

---

### 3.3 Module: Checkout & Đơn hàng (ORDER)

#### ORDER-001: Quản lý Địa chỉ

| Thuộc tính     | Mô tả                                       |
| -------------- | ------------------------------------------- |
| **Mô tả**      | Thêm/sửa/xoá địa chỉ giao hàng              |
| **CRUD**       | Create, Read, Update, Delete                |
| **Bắt buộc**   | Tên người nhận, SĐT, Tỉnh, Huyện, Xã, Đường |
| **Mặc định**   | Có thể set 1 địa chỉ mặc định               |
| **Validation** | SĐT định dạng, tỉnh/huyện/xã từ danh mục    |
| **Trạng thái** | MVP                                         |

#### ORDER-002: Checkout Quy trình

| Thuộc tính     | Mô tả                                                  |
| -------------- | ------------------------------------------------------ |
| **Mô tả**      | Quy trình thanh toán: xác thực → đặt hàng → thanh toán |
| **Bước 1**     | Kiểm tra giỏ hàng có hợp lệ (tồn kho, min_order)       |
| **Bước 2**     | Chọn/nhập địa chỉ giao hàng                            |
| **Bước 3**     | Tính phí vận chuyển                                    |
| **Bước 4**     | Xem lại đơn hàng, mã giảm                              |
| **Bước 5**     | Tạo đơn hàng (lock tồn kho)                            |
| **Bước 6**     | Thanh toán (Stripe)                                    |
| **Trạng thái** | MVP                                                    |

#### ORDER-003: Tạo Đơn hàng

| Thuộc tính         | Mô tả                                       |
| ------------------ | ------------------------------------------- |
| **Mô tả**          | Tạo đơn hàng từ giỏ hàng, lock tồn kho      |
| **Quy tắc**        | Atomic transaction: all or nothing          |
| **Lock Inventory** | reserved = + qty (ngăn overselling)         |
| **Mã đơn**         | Tự động sinh: ORD-YYYYMMDD-XXXXX (duy nhất) |
| **Status**         | PENDING (chờ thanh toán)                    |
| **Nếu lỗi**        | Rollback, giải phóng reserved inventory     |
| **Trạng thái**     | MVP                                         |

#### ORDER-004: Quản lý Đơn (Khách)

| Thuộc tính     | Mô tả                                   |
| -------------- | --------------------------------------- |
| **Mô tả**      | Khách xem danh sách, chi tiết đơn hàng  |
| **Danh sách**  | Lọc: tất cả, chờ giao, giao, hoàn, hủy  |
| **Chi tiết**   | Mã đơn, ngày, sản phẩm, giá, trạng thái |
| **Timeline**   | Hiển thị thời gian trạng thái thay đổi  |
| **Hủy đơn**    | Chỉ khi status = PENDING                |
| **Trạng thái** | MVP                                     |

#### ORDER-005: Quản lý Đơn (Admin)

| Thuộc tính       | Mô tả                                                   |
| ---------------- | ------------------------------------------------------- |
| **Mô tả**        | Admin quản lý tất cả đơn hàng                           |
| **Danh sách**    | Lọc, tìm kiếm, xuất dữ liệu                             |
| **Chi tiết**     | Như khách, + note nội bộ, hoàn tiền                     |
| **Chuyển trạng** | PENDING → CONFIRMED → PROCESSING → SHIPPING → DELIVERED |
| **Hoàn tiền**    | Admin request hoàn tiền qua Stripe API                  |
| **Trạng thái**   | MVP                                                     |

---

### 3.4 Module: Thanh toán Stripe (PAYMENT) ⭐

#### PAYMENT-001: Tạo Payment Intent

| Thuộc tính     | Mô tả                                         |
| -------------- | --------------------------------------------- |
| **Mô tả**      | Backend tạo Stripe PaymentIntent cho đơn hàng |
| **API**        | POST /api/v1/stripe/tao-intent                |
| **Tham số**    | { donHangId, soTien, tienTe }                 |
| **Validate**   | Kiểm tra đơn tồn tại & số tiền khớp           |
| **Trả về**     | { clientSecret, stripeIntentId }              |
| **Ghi chú**    | clientSecret cần gửi cho frontend an toàn     |
| **Trạng thái** | MVP (QUAN TRỌNG)                              |

#### PAYMENT-002: Xác nhận Thanh toán (Client-side)

| Thuộc tính     | Mô tả                                            |
| -------------- | ------------------------------------------------ |
| **Mô tả**      | Frontend xác nhận thanh toán với Stripe.js       |
| **Quy trình**  | confirmCardPayment(clientSecret) via Stripe.js   |
| **Card data**  | Stripe.js xử lý (KHÔNG gửi server)               |
| **3D Secure**  | Tự động nếu required                             |
| **Kết quả**    | succeeded / processing / requires_action / error |
| **Trạng thái** | MVP (QUAN TRỌNG)                                 |

#### PAYMENT-003: Xử lý Webhook

| Thuộc tính     | Mô tả                                            |
| -------------- | ------------------------------------------------ |
| **Mô tả**      | Webhook từ Stripe cập nhật trạng thái thanh toán |
| **Endpoint**   | POST /api/v1/webhooks/stripe                     |
| **Sự kiện**    | payment_intent.succeeded, payment_failed, etc    |
| **Xác minh**   | Kiểm tra chữ ký webhook bắt buộc                 |
| **Xử lý**      | Idempotent (cùng event = cùng result)            |
| **Cập nhật**   | ThanhToan.status, DonHang.status, tồn kho        |
| **Trạng thái** | MVP (QUAN TRỌNG)                                 |

#### PAYMENT-004: Xử lý Hoàn tiền

| Thuộc tính     | Mô tả                                     |
| -------------- | ----------------------------------------- |
| **Mô tả**      | Admin yêu cầu hoàn tiền qua Stripe API    |
| **API**        | POST /api/v1/admin/hoan-tien/:thanhToanId |
| **Params**     | { soTien, lyDo }                          |
| **Validate**   | Chỉ hoàn tiền nếu status = ĐÃ_THANH_TOAN  |
| **Stripe API** | stripe.refunds.create()                   |
| **Cập nhật**   | Refund record, ThanhToan.status, tồn kho  |
| **Trạng thái** | MVP                                       |

#### PAYMENT-005: Xử lý Lỗi & Thử lại

| Thuộc tính      | Mô tả                                       |
| --------------- | ------------------------------------------- |
| **Mô tả**       | Xử lý lỗi thanh toán, thử lại, fallback     |
| **Lỗi thẻ**     | Từ chối, hết hạn, v.v. → hiển thị cho khách |
| **3D Secure**   | Hiển thị modal xác thực → hoàn thiện auth   |
| **Network**     | Timeout → thử lại với exponential backoff   |
| **Idempotency** | Khóa idempotency ngăn ghi kép               |
| **Trạng thái**  | MVP (QUAN TRỌNG)                            |

#### PAYMENT-006: Bảo mật & PCI DSS

| Thuộc tính      | Mô tả                                         |
| --------------- | --------------------------------------------- |
| **Mô tả**       | Tuân thủ PCI DSS, không xử lý dữ liệu thẻ thô |
| **Card Data**   | Stripe.js xử lý (không gửi server)            |
| **API Keys**    | Mã hóa biến môi trường (env var)              |
| **Webhook Sig** | Kiểm tra signature bắt buộc                   |
| **HTTPS**       | Tất cả thanh toán qua HTTPS                   |
| **Trạng thái**  | MVP (BẮTBUỘC)                                 |

---

### 3.5 Module: Tài khoản Khách hàng (ACCOUNT)

#### ACCOUNT-001: Hồ sơ Người dùng

| Thuộc tính     | Mô tả                          |
| -------------- | ------------------------------ |
| **Mô tả**      | Xem/sửa thông tin hồ sơ        |
| **Trường**     | Tên, Email, SĐT, Ảnh đại diện  |
| **Validate**   | Email định dạng, SĐT định dạng |
| **Upload ảnh** | Crop & upload avatar           |
| **Trạng thái** | MVP                            |

#### ACCOUNT-002: Quản lý Mật khẩu

| Thuộc tính     | Mô tả                                |
| -------------- | ------------------------------------ |
| **Mô tả**      | Đổi mật khẩu, reset mật khẩu         |
| **Validate**   | Mật khẩu cũ (xác thực), mới (strong) |
| **Hash**       | bcrypt, không lưu plaintext          |
| **Trạng thái** | MVP                                  |

#### ACCOUNT-003: Xoá Tài khoản

| Thuộc tính      | Mô tả                           |
| --------------- | ------------------------------- |
| **Mô tả**       | Xoá tài khoản (soft delete)     |
| **Xác nhận**    | Yêu cầu confirm + nhập mật khẩu |
| **Giữ dữ liệu** | Lịch sử mua, đánh giá vẫn giữ   |
| **Trạng thái**  | MVP                             |

---

### 3.6 Module: Đánh giá & Xếp hạng (REVIEW)

#### REVIEW-001: Viết Đánh giá

| Thuộc tính     | Mô tả                                           |
| -------------- | ----------------------------------------------- |
| **Mô tả**      | Khách viết review sau khi nhận hàng             |
| **Điều kiện**  | Chỉ cho nếu order status = ĐÃ_NHAN, 1 review/sp |
| **Trường**     | Sao (1-5), Tiêu đề (optional), Nội dung, Ảnh    |
| **Xác minh**   | Verify purchase (đơn hàng thực tế)              |
| **Moderation** | Duyệt hoặc auto-approve (config)                |
| **Trạng thái** | MVP                                             |

#### REVIEW-002: Hiển thị Đánh giá

| Thuộc tính      | Mô tả                               |
| --------------- | ----------------------------------- |
| **Mô tả**       | Hiển thị review trên trang sản phẩm |
| **Trung bình**  | Sao trung bình, số review           |
| **Sắp xếp**     | Mới nhất hoặc hữu ích nhất          |
| **Phân layout** | Hiển thị 5-10 review, "Xem tất cả"  |
| **Trạng thái**  | MVP                                 |

#### REVIEW-003: Quản lý Review (Admin)

| Thuộc tính     | Mô tả                                       |
| -------------- | ------------------------------------------- |
| **Mô tả**      | Admin duyệt, ẩn, xoá review                 |
| **Danh sách**  | Hiển thị tất cả review (approved + pending) |
| **Duyệt**      | Approve / Reject (có ghi chú)               |
| **Ẩn**         | Ẩn review không phù hợp                     |
| **Trạng thái** | MVP (Optional)                              |

---

### 3.7 Module: Khuyến mãi & Giảm giá (PROMO)

#### PROMO-001: Quản lý Mã giảm Giá

| Thuộc tính     | Mô tả                                         |
| -------------- | --------------------------------------------- |
| **Mô tả**      | Admin tạo/sửa mã giảm giá (coupon)            |
| **Trường**     | Mã (unique), loại (%, tiền fixed, miễn ship)  |
| **Điều kiện**  | Min order, target (all/product/category)      |
| **Giới hạn**   | Usage limit, per-user limit, ngày hết hạn     |
| **Validate**   | Mã bắt buộc, loại định rõ, hạn sử dụng hợp lệ |
| **Trạng thái** | MVP                                           |

#### PROMO-002: Quản lý Combo Sản phẩm

| Thuộc tính     | Mô tả                                   |
| -------------- | --------------------------------------- |
| **Mô tả**      | Admin tạo combo: N sản phẩm → giá combo |
| **Trường**     | Tên, danh sách SP, giá combo, ảnh       |
| **Tính giảm**  | Discount % hoặc Discount tiền           |
| **Hiển thị**   | Trên trang chủ hoặc module Khuyến mãi   |
| **Trạng thái** | MVP (Optional)                          |

---

### 3.8 Module: Admin Dashboard - Phân tích (ANALYTICS)

#### ANALYTICS-001: KPI Dashboard

| Thuộc tính     | Mô tả                                             |
| -------------- | ------------------------------------------------- |
| **Mô tả**      | Hiển thị KPI tổng quan: doanh thu, đơn, khách mới |
| **Metric**     | Revenue (today/month/all-time), Orders, Customers |
| **Thời gian**  | Hôm nay, Tháng này, Toàn thời gian                |
| **Biểu đồ**    | Revenue trend (7 ngày, 30 ngày, năm)              |
| **Trạng thái** | MVP                                               |

#### ANALYTICS-002: Báo cáo Bán hàng

| Thuộc tính     | Mô tả                                    |
| -------------- | ---------------------------------------- |
| **Mô tả**      | Báo cáo doanh thu, số đơn theo thời gian |
| **Loại**       | Theo ngày, tuần, tháng, năm              |
| **Metric**     | Revenue, # Orders, Avg Order Value       |
| **Export**     | CSV hoặc PDF (optional)                  |
| **Trạng thái** | MVP                                      |

#### ANALYTICS-003: Phân tích Khách hàng

| Thuộc tính     | Mô tả                                        |
| -------------- | -------------------------------------------- |
| **Mô tả**      | Khách hàng mới, repeat rate, LTV             |
| **Metric**     | New customers, Repeat rate %, Lifetime Value |
| **Segment**    | Theo tháng, thành phố (optional)             |
| **Trạng thái** | MVP                                          |

#### ANALYTICS-004: Báo cáo Sản phẩm

| Thuộc tính     | Mô tả                               |
| -------------- | ----------------------------------- |
| **Mô tả**      | Sản phẩm bán chạy, bán chậm, review |
| **Top SP**     | Top 10 bán chạy (# sold, revenue)   |
| **Low SP**     | SP bán chậm (< N units/month)       |
| **Review**     | SP có review cao/thấp nhất          |
| **Trạng thái** | MVP                                 |

---

### 3.9 Module: Admin Dashboard - Sản phẩm (ADMIN-PRODUCT)

#### ADMIN-PRODUCT-001: Danh sách Sản phẩm (Admin)

| Thuộc tính     | Mô tả                                    |
| -------------- | ---------------------------------------- |
| **Mô tả**      | Admin xem danh sách tất cả sản phẩm      |
| **Cột**        | Ảnh, Tên, Danh mục, Giá, Tồn kho, Status |
| **Hành động**  | Edit, Delete, View detail                |
| **Lọc**        | Theo danh mục, status, kiểm tìm          |
| **Trạng thái** | MVP                                      |

#### ADMIN-PRODUCT-002: Quản lý Tồn kho

| Thuộc tính     | Mô tả                                      |
| -------------- | ------------------------------------------ |
| **Mô tả**      | Cập nhật, xem lịch sử tồn kho              |
| **Hành động**  | IMPORT, EXPORT, ADJUST, RETURN, DAMAGE     |
| **Log**        | Lịch sử thay đổi (action, qty, user, time) |
| **Alert**      | Cảnh báo < min_quantity                    |
| **Trạng thái** | MVP                                        |

---

### 3.10 Module: Admin Dashboard - Đơn hàng (ADMIN-ORDER)

#### ADMIN-ORDER-001: Quản lý Đơn hàng (Admin)

| Thuộc tính     | Mô tả                                  |
| -------------- | -------------------------------------- |
| **Mô tả**      | Admin quản lý tất cả đơn hàng          |
| **Cột**        | Mã đơn, Ngày, Khách, Tổng tiền, Status |
| **Lọc**        | Theo status, ngày, khách, tổng tiền    |
| **Chi tiết**   | Sản phẩm, địa chỉ, thanh toán, note    |
| **Thay đổi**   | Cập nhật status, note, xử lý hoàn tiền |
| **Trạng thái** | MVP                                    |

---

### 3.11 Module: Admin Dashboard - Khách hàng (ADMIN-CUSTOMER)

#### ADMIN-CUSTOMER-001: Danh sách Khách hàng

| Thuộc tính     | Mô tả                                     |
| -------------- | ----------------------------------------- |
| **Mô tả**      | Admin xem danh sách khách hàng            |
| **Cột**        | Tên, Email, SĐT, Ngày đăng ký, # Đơn, LTV |
| **Lọc**        | Tìm kiếm theo tên/email/SĐT               |
| **Chi tiết**   | Hồ sơ, đơn hàng, địa chỉ, note            |
| **Quản lý**    | Suspend/Active account                    |
| **Trạng thái** | MVP                                       |

---

### 3.12 Module: Admin Dashboard - Cài đặt (ADMIN-SETTINGS)

#### ADMIN-SETTINGS-001: Thông tin Cửa hàng

| Thuộc tính     | Mô tả                                   |
| -------------- | --------------------------------------- |
| **Mô tả**      | Cấu hình thông tin cửa hàng             |
| **Trường**     | Tên, Logo, Liên hệ, Địa chỉ, Chính sách |
| **Logo**       | Upload & hiển thị trên trang chủ        |
| **Quyền**      | Super Admin only                        |
| **Trạng thái** | MVP                                     |

#### ADMIN-SETTINGS-002: Cấu hình Stripe

| Thuộc tính     | Mô tả                                            |
| -------------- | ------------------------------------------------ |
| **Mô tả**      | Cấu hình Stripe API keys                         |
| **Keys**       | Publishable key (frontend), Secret key (backend) |
| **Test/Live**  | Chế độ test vs. production                       |
| **Validate**   | Kiểm tra kết nối Stripe                          |
| **Quyền**      | Super Admin only                                 |
| **Trạng thái** | MVP (QUAN TRỌNG)                                 |

#### ADMIN-SETTINGS-003: Email Templates

| Thuộc tính     | Mô tả                                            |
| -------------- | ------------------------------------------------ |
| **Mô tả**      | Tạo/sửa email templates (xác nhận, hóa đơn, v.v) |
| **Template**   | Order confirmation, Invoice, Shipping, Refund    |
| **Customize**  | HTML editor hoặc template builder                |
| **Quyền**      | Admin hoặc Super Admin                           |
| **Trạng thái** | MVP                                              |

---

## 4. Phân quyền RBAC (Admin Roles)

### 4.1 Ma trận Phân quyền

| Role                | Mô tả                         | Quyền chính                            | CRUD SP | CRUD DH | View Analytics | Settings |
| ------------------- | ----------------------------- | -------------------------------------- | ------- | ------- | -------------- | -------- |
| **Super Admin**     | Toàn quyền hệ thống           | Xem/sửa/xoá tất cả, phân quyền, config | Có      | Có      | Có             | Có       |
| **Admin Sản phẩm**  | Quản lý sản phẩm & tồn kho    | CRUD sản phẩm, tồn kho                 | Có      | Không   | Không          | Không    |
| **Admin Đơn hàng**  | Quản lý đơn hàng & vận chuyển | Xem/cập nhật đơn, hoàn tiền            | Không   | Có      | Không          | Không    |
| **Admin Phân tích** | Xem báo cáo & phân tích       | Xem analytics, export báo cáo          | Không   | Không   | Có             | Không    |

### 4.2 Quy tắc Phân quyền

- **Super Admin:** Truy cập tất cả, bao gồm cài đặt Stripe, email templates
- **Admin Sản phẩm:** Chỉ quản lý sản phẩm, biến thể, tồn kho
- **Admin Đơn hàng:** Chỉ quản lý đơn, trạng thái, hoàn tiền
- **Admin Phân tích:** Chỉ xem báo cáo, không thể sửa dữ liệu

---

## 5. Danh mục & Cấu hình (Admin Quản trị)

### 5.1 Danh mục Sản phẩm (mặc định)

- Thời trang
- Điện tử
- Gia dụng
- Làm đẹp
- Thực phẩm
- Khác

### 5.2 Thương hiệu (mặc định)

- Vinfast
- Samsung
- LG
- Panasonic
- v.v. (config)

### 5.3 Mã giảm giá (ví dụ)

| Mã       | Loại      | Giá trị | Min Order | Hạn dùng   |
| -------- | --------- | ------- | --------- | ---------- |
| SAVE10   | %         | 10%     | 50,000    | 31/03/2026 |
| NEWUSER  | Tiền      | 20,000  | 100,000   | 31/05/2026 |
| FREESHIP | Miễn ship | —       | 200,000   | 30/04/2026 |

### 5.4 Phí vận chuyển (mặc định)

| Tỉnh   | Phí    | Miễn phí từ |
| ------ | ------ | ----------- |
| Hà Nội | 30,000 | 300,000     |
| TP.HCM | 40,000 | 400,000     |
| Khác   | 60,000 | 500,000     |

---

## 6. Tích hợp API & External Services

### 6.1 Stripe API

| ID      | Hạng mục        | Mô tả                  | Tham số           | Dữ liệu trả về | Ghi chú         |
| ------- | --------------- | ---------------------- | ----------------- | -------------- | --------------- |
| API-001 | Payment Intent  | Tạo Payment Intent     | amount, currency  | clientSecret   | Yêu cầu key     |
| API-002 | Confirm Payment | Xác nhận thanh toán    | clientSecret      | status, amount | Client-side     |
| API-003 | Create Refund   | Tạo hoàn tiền          | intent_id, amount | refund_id      | Server-side     |
| API-004 | Webhook Events  | Nhận webhook từ Stripe | signature         | event_data     | Bắt buộc verify |

### 6.2 Email Service

| ID        | Hạng mục           | Mô tả               | Template         | Ghi chú             |
| --------- | ------------------ | ------------------- | ---------------- | ------------------- |
| EMAIL-001 | Order Confirmation | Xác nhận đơn hàng   | Order confirmed  | Gửi khi tạo đơn     |
| EMAIL-002 | Payment Success    | Xác nhận thanh toán | Payment received | Sau khi thanh toán  |
| EMAIL-003 | Shipping           | Thông báo gửi hàng  | Order shipped    | Khi cập nhật status |
| EMAIL-004 | Refund             | Thông báo hoàn tiền | Refund processed | Khi hoàn tiền       |

---

## 7. Điều kiện Nghiệm thu (Acceptance Criteria)

### 7.1 Danh mục Sản phẩm

- [ ] Hiển thị danh sách 12/20 sản phẩm/trang
- [ ] Lọc theo danh mục, giá, thương hiệu hoạt động
- [ ] Tìm kiếm toàn văn bản hoạt động
- [ ] Chi tiết sản phẩm: ảnh, giá, variant, review hiển thị chính xác
- [ ] Chọn variant: giá & tồn kho cập nhật ngay

### 7.2 Giỏ hàng

- [ ] Thêm sản phẩm: kiểm tra tồn kho, merge nếu đã có
- [ ] Cập nhật số lượng: validate tồn kho
- [ ] Áp dụng mã: discount tính đúng
- [ ] Tính phí vận chuyển: dựa trên địa chỉ
- [ ] Giỏ lưu qua phiên (localStorage + DB)

### 7.3 Checkout & Thanh toán

- [ ] Quy trình checkout đầy đủ, rõ ràng
- [ ] Lock inventory khi tạo đơn
- [ ] Payment Intent tạo thành công
- [ ] Stripe.js confirm: không gửi card data server
- [ ] Webhook xử lý: idempotent, cập nhật đơn/thanh toán
- [ ] Hoàn tiền: Stripe API hoạt động

### 7.4 Admin Dashboard

- [ ] CRUD sản phẩm, biến thể hoạt động
- [ ] Quản lý tồn kho: log chi tiết
- [ ] Quản lý đơn hàng: chuyển trạng thái, hoàn tiền
- [ ] Analytics: KPI, báo cáo load chính xác
- [ ] Cài đặt Stripe: config key, test kết nối

---

## 8. Checklist Triển khai

### 8.1 Môi trường

- [ ] Database PostgreSQL với schema E-Commerce
- [ ] Stripe account (test + production keys)
- [ ] Email service credentials
- [ ] Redis cache (nếu cần)

### 8.2 Backend API

- [ ] RESTful API với 80+ endpoints
- [ ] JWT authentication, RBAC enforce
- [ ] Stripe SDK tích hợp
- [ ] Webhook handler (signature verification)
- [ ] Inventory locking logic
- [ ] Email notification queue

### 8.3 Frontend (React SPA)

- [ ] Component library (Tailwind + shadcn/ui)
- [ ] Stripe.js integration (@stripe/react-stripe-js)
- [ ] Form validation, error handling
- [ ] Shopping cart state management
- [ ] Product filtering & search

### 8.4 Admin Dashboard (React)

- [ ] CRUD interfaces
- [ ] Analytics charts (Recharts)
- [ ] RBAC-based menu
- [ ] Settings page (Stripe config)

### 8.5 Tài liệu

- [ ] Swagger API docs
- [ ] Database schema diagram (ERD)
- [ ] Deployment guide
- [ ] Admin user manual

---

## 9. User Stories Tham khảo

> **Khách hàng:**
> _"Với tư cách là khách hàng, tôi muốn duyệt sản phẩm, thêm vào giỏ, thanh toán qua thẻ credit một cách an toàn và nhanh chóng."_

> **Admin Sản phẩm:**
> _"Với tư cách là admin, tôi muốn quản lý sản phẩm, biến thể, tồn kho để kiểm soát inventory hiệu quả."_

> **Admin Đơn hàng:**
> _"Với tư cách là admin, tôi muốn quản lý đơn hàng, cập nhật trạng thái, xử lý hoàn tiền để phục vụ khách tốt nhất."_

> **Super Admin:**
> _"Với tư cách là super admin, tôi muốn cấu hình Stripe keys, email templates để hệ thống hoạt động toàn vẹn."_

---

## 10. Phụ lục

### 10.1 Định dạng Dữ liệu

| Loại          | Định dạng                             |
| ------------- | ------------------------------------- |
| Ngày giờ      | `dd/mm/yyyy hh:mm` (UTC+7)            |
| Giá tiền      | `x,xxx,xxx VNĐ` (định dạng ngăn cách) |
| Số điện thoại | `0xxx.xxx.xxx` hoặc `1900.xxxx`       |
| Tồn kho       | `Số nguyên (units)`                   |

### 10.2 Retention Policy

| Đối tượng                      | Thời gian lưu           |
| ------------------------------ | ----------------------- |
| Đơn hàng (DELIVERED/CANCELLED) | Vĩnh viễn (audit trail) |
| Thanh toán (PAID/REFUNDED)     | Vĩnh viễn (audit trail) |
| Cart (abandoned)               | 30 ngày                 |
| Payment Intent (failed)        | 90 ngày                 |

### 10.3 Performance Targets

| Metric               | Target                    |
| -------------------- | ------------------------- |
| Product List Load    | < 100ms                   |
| Create PaymentIntent | < 300ms (Stripe + Server) |
| Confirm Payment      | < 500ms (Stripe)          |
| API Response (avg)   | < 200ms                   |
| Page Load Time       | < 3 seconds               |

### 10.4 Security Checklist

- [ ] PCI DSS compliance (no raw card data)
- [ ] HTTPS everywhere
- [ ] Webhook signature verification
- [ ] Idempotency keys for payments
- [ ] Rate limiting on payment endpoints
- [ ] SQL injection prevention (Prisma)
- [ ] CSRF protection
- [ ] Password hashing (bcrypt)

---

## 11. Timeline & Milestones

| Sprint | Focus                          | Duration | Deliverables                        |
| ------ | ------------------------------ | -------- | ----------------------------------- |
| 0      | Infrastructure, Auth, Setup    | Week 1   | DB, API setup, Stripe account       |
| 1      | Product Catalog, Categories    | Week 2   | Product CRUD, search, filter        |
| 2      | Cart, Checkout, Address        | Week 3   | Full checkout flow                  |
| 3      | **Stripe Payment Integration** | Week 4   | Payment Intent, webhook, refund     |
| 4      | Reviews, Promotions, Account   | Week 5   | Full feature set                    |
| 5      | Admin Dashboard                | Week 6   | CRUD, analytics, settings           |
| 6      | Testing, Documentation, Launch | Week 7   | UAT, performance tuning, deployment |

**Total Duration:** 6-7 weeks

---

**Trạng thái:** 🟢 Sẵn sàng phát triển
**Cập nhật lần cuối:** 08/03/2026
**Phiên bản:** 1.0
