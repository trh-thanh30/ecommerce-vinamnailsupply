# Use Case: Add to Cart (UC-CART-001)

## 1. Goal

Cho phép người dùng (cả khách vãng lai và người dùng đã đăng nhập) thêm sản phẩm hoặc biến thể sản phẩm vào giỏ hàng để chuẩn bị cho quá trình thanh toán.

## 2. Actors

- **Guest (Khách vãng lai):** Người dùng chưa đăng nhập.
- **Customer (Khách hàng):** Người dùng đã đăng nhập.

## 3. Pre-conditions

- Sản phẩm/Biến thể phải đang ở trạng thái `ACTIVE` (đã xuất bản).
- Người dùng đang truy cập vào trang chi tiết sản phẩm hoặc danh sách sản phẩm.
- Nếu là Guest, hệ thống phải đã cấp `guestId` (lưu trong cookie/localStorage).

## 4. Main Flow (Success)

1. Người dùng chọn sản phẩm và (tùy chọn) biến thể (Size, Màu sắc...).
2. Người dùng nhập số lượng (mặc định là 1).
3. Người dùng nhấn nút **"Thêm vào giỏ"**.
4. Frontend gửi yêu cầu `POST /api/v1/cart/add` kèm theo `product_id`, `variant_id` (nếu có) và `quantity`.
5. Backend xác thực thông tin:
   - Kiểm tra `product_id` và `variant_id` có tồn tại và hợp lệ không.
   - Kiểm tra số lượng có hợp lệ không (tối thiểu 1).
6. Backend xác định giỏ hàng:
   - Nếu có `userId` (đã đăng nhập), tìm giỏ hàng của `userId`.
   - Nếu không có `userId`, sử dụng `guestId` để tìm giỏ hàng.
   - Nếu chưa có giỏ hàng, hệ thống tự động tạo mới.
7. Backend kiểm tra xem sản phẩm/biến thể đã tồn tại trong giỏ hàng chưa:
   - **Trường hợp đã có:** Cập nhật số lượng mới = số lượng hiện tại + số lượng thêm vào.
   - **Trường hợp chưa có:** Tạo mới một mục (`CartItem`) trong giỏ hàng.
8. Backend trả về thông tin giỏ hàng đã cập nhật hoặc thông báo thành công.
9. Frontend hiển thị thông báo "Thêm vào giỏ hàng thành công" (Toast notification).
10. Mini-cart hoặc badge trên icon giỏ hàng được cập nhật số lượng mới.

## 5. Alternative Flows

### 5.1. Thêm sản phẩm từ trang danh sách (Fast Add)

- Bước 1: Người dùng nhấn "Thêm vào giỏ" ngay tại card sản phẩm.
- Bước 2: Nếu sản phẩm không có biến thể, hệ thống thực hiện luồng chính với số lượng = 1.
- Bước 3: Nếu sản phẩm có nhiều biến thể, hệ thống hiển thị popup/drawer chọn biến thể trước khi thực hiện luồng chính.

### 5.2. Chuyển đổi từ Guest sang Authenticated (Merge Cart)

- Khi người dùng đăng nhập thành công, hệ thống sẽ tự động gọi API `POST /api/v1/cart/merge` để gộp các sản phẩm trong giỏ hàng Guest vào giỏ hàng của User.
- Xem chi tiết tại tài liệu [Gộp giỏ hàng (UC-CART-002)](./UC-CART-002-merge-cart.md) _(nếu có)_.

## 6. Business Rules & Validation

- **BR-1 (Quantity Validation):** Số lượng thêm vào phải là số nguyên dương (>= 1).
- **BR-2 (Stock Check):** (Tương lai) Kiểm tra tồn kho thực tế trước khi thêm vào giỏ. Nếu vượt quá tồn kho, hiển thị lỗi "Không đủ hàng".
- **BR-3 (Cart Limit):** Giới hạn số lượng tối đa cho mỗi mục hoặc tổng số mục trong giỏ (ví dụ: tối đa 50 sản phẩm khác nhau).
- **BR-4 (Guest Expiry):** Giỏ hàng Guest sẽ được lưu trữ trong DB trong vòng 30 ngày (theo Retention Policy).

## 7. Post-conditions

- Sản phẩm được lưu trữ bền vững trong database gắn với `userId` hoặc `guestId`.
- Tổng tiền (`subtotal`) của giỏ hàng được tính toán lại.

## 8. Error Flows

- **E-1 (Product Not Found):** Trả về lỗi 404 nếu sản phẩm/biến thể không tồn tại hoặc đã bị xóa.
- **E-2 (Invalid Input):** Trả về lỗi 400 nếu dữ liệu không đúng định dạng (ví dụ: số lượng âm).
- **E-3 (Guest ID Missing):** Trả về lỗi 401/400 nếu hệ thống không thể xác định được người dùng.
