# Shipping Fee, COD, and Checkout Total Design

## Mục tiêu

Shipping fee không nên là một con số hardcode ở client. Hệ thống cần cho admin cấu hình rule giao hàng, rồi backend dùng rule đó để tính phí ship và quyết định phương thức COD có được phép chọn hay không.

Client shop chỉ nên hiển thị kết quả tính toán hoặc estimate. Checkout final phải luôn lấy lại từ backend để tránh sai giá, sai coupon, sai COD hoặc bị bypass từ browser.

## Khái niệm chính

### Shipping rule

Một record `shipping_fee` là một rule tính phí ship. Rule này hiện đang dùng cho cả shipping fee và giới hạn COD.

Các field chính:

| Field                          | Ý nghĩa                                                                                              |
| ------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `country`                      | Quốc gia áp dụng rule. Admin đang dùng `UK`; checkout có thể gửi `GB`, backend normalize `GB -> UK`. |
| `area`                         | Thành phố/khu vực áp dụng rule. Ví dụ `London`. Nếu null thì là rule mặc định cho cả country.        |
| `min_distance`, `max_distance` | Khoảng cách km áp dụng rule nếu tính theo bán kính.                                                  |
| `base_fee`                     | Phí ship cố định ban đầu.                                                                            |
| `per_km_fee`                   | Phí cộng thêm mỗi km, nếu có distance.                                                               |
| `free_above`                   | Nếu giá trị đơn hàng từ ngưỡng này trở lên thì ship = 0.                                             |
| `cod_enabled`                  | COD có được bật cho rule này không.                                                                  |
| `cod_min_order_value`          | Giá trị đơn hàng tối thiểu để được COD.                                                              |
| `cod_max_order_value`          | Giá trị đơn hàng tối đa để được COD.                                                                 |

## Thứ tự match rule

Backend dùng `ShippingFeeService` để tìm rule theo thứ tự:

1. Match theo `country + area`.
2. Nếu không có area rule, match theo `country + distance range`.
3. Nếu vẫn không có, fallback về rule mặc định của country:

```text
country = UK
area = null
min_distance = null
max_distance = null
```

Nếu không match rule nào thì shipping fee trả về `0`, nhưng COD sẽ không khả dụng vì không có rule cho vùng giao hàng.

## Cách tính shipping fee

Sau khi tìm được rule:

```text
if free_above exists and orderValue >= free_above:
  shippingFee = 0
else:
  shippingFee = base_fee + (distance * per_km_fee nếu có distance và per_km_fee)
```

Ví dụ:

```text
Rule:
country = UK
area = London
base_fee = 5
per_km_fee = null
free_above = 100

Đơn hàng London, subtotal = 80
=> shippingFee = 5

Đơn hàng London, subtotal = 120
=> shippingFee = 0
```

Ví dụ theo bán kính:

```text
Rule:
country = UK
area = null
min_distance = 0
max_distance = 10
base_fee = 4
per_km_fee = 0.5

Đơn hàng có distance = 8
=> shippingFee = 4 + 8 * 0.5 = 8
```

## Cách quyết định COD

COD không chỉ phụ thuộc payment method user chọn. Backend phải kiểm tra:

1. Có match được shipping rule không.
2. Rule đó có `cod_enabled = true` không.
3. Tổng tiền đơn hàng có nằm trong min/max COD không.

```text
if no rule:
  COD unavailable
if cod_enabled = false:
  COD unavailable
if totalAmount < cod_min_order_value:
  COD unavailable
if totalAmount > cod_max_order_value:
  COD unavailable
else:
  COD available
```

Lưu ý: COD đang dùng `totalAmount` sau shipping/coupon, không dùng subtotal gốc. Nếu muốn business rule là "COD theo subtotal hàng trước giảm", cần đổi rõ trong backend.

## Luồng cart page

Cart page có `CalculateShippingDialog`.

Mục tiêu của dialog này chỉ là estimate trước checkout:

```text
User ở cart
-> nhập area / distance optional
-> client gọi GET /shipping-fees/calc
-> lưu shipping estimate vào cart store
-> BasketTotals hiển thị subtotal + estimated shipping
```

Quan trọng:

- Estimate ở cart không phải số tiền final.
- Nếu chưa tính ship, `shippingFee = null`, UI hiển thị `Not calculated`.
- Không được coi `0` mặc định là free shipping.
- Distance không nên mặc định `0`, vì có thể làm match sai rule bán kính 0 km.

## Luồng checkout page

Checkout là nguồn tính tiền chính xác.

```text
User nhập hoặc chọn address
-> client gọi POST /payment/preview
-> backend lấy cart items, coupon, address
-> backend tính subtotal
-> backend tính shipping fee
-> backend tính discount/coupon
-> backend tính totalAmount
-> backend trả previewData
-> UI hiển thị previewData
```

Khi user bấm Place Order:

```text
Client gửi POST /payment
-> backend tính lại toàn bộ checkout state
-> backend kiểm tra COD nếu payment_method = CASH_ON_DELIVERY
-> backend tạo order/payment
```

Điểm quan trọng: client preview chỉ để hiển thị. Backend vẫn tính lại lúc tạo order.

## Tax / VAT hiện tại

Hiện backend chưa có field tax riêng trong preview hoặc order total.

Vì vậy client không được tự hardcode:

```text
VAT = total * 0.2
```

Nếu sau này cần VAT đúng chuẩn, nên thêm backend fields:

```typescript
{
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  taxAmount: number;
  totalAmount: number;
  pricesIncludeTax: boolean;
}
```

Sau đó client chỉ render `taxAmount` từ backend.

## Vì sao cart và checkout có thể khác nhau?

Cart page chỉ có estimate vì user có thể chưa nhập địa chỉ đầy đủ. Checkout có địa chỉ, coupon, selected items và payment method cụ thể hơn.

Ví dụ:

```text
Cart:
area = London
orderValue = 80
=> estimate shipping = 5

Checkout:
user đổi address sang Manchester
coupon freeship được áp dụng
=> final shipping = 0
```

Đây là hành vi đúng. Cart estimate không nên được gửi thẳng thành order total.

## Giới hạn hiện tại

### 1. Bán kính chưa tự động

Hệ thống đã có field `min_distance`, `max_distance`, `per_km_fee`, nhưng chưa tự tính distance từ địa chỉ khách.

Muốn bán kính hoạt động tự động cần thêm:

- Tọa độ shop/kho: latitude, longitude.
- Geocode địa chỉ hoặc postcode khách thành latitude, longitude.
- Hàm tính khoảng cách.
- Gửi `distance` vào `ShippingFeeService`.

Hiện tại distance chỉ dùng được nếu client hoặc hệ thống khác truyền vào.

### 2. Area matching còn đơn giản

Hiện area match theo string equals, case-insensitive.

Ví dụ admin lưu:

```text
London
```

Checkout gửi:

```text
Greater London
```

Hai giá trị này sẽ không match.

Nếu muốn ổn định hơn, nên chuẩn hóa theo postcode district/outward code, ví dụ:

```text
SW1A
M1
B1
```

hoặc lưu bảng vùng giao hàng riêng.

### 3. Country code cần thống nhất

UI address dùng `GB`, admin shipping rule dùng `UK`. Backend hiện normalize `GB -> UK` để tránh lệch.

Về lâu dài nên chọn một chuẩn duy nhất. Khuyến nghị dùng ISO country code `GB` ở toàn hệ thống.

## Khuyến nghị phase tiếp theo

1. Thêm `taxAmount` từ backend nếu business cần VAT breakdown.
2. Thêm shop origin coordinate trong settings.
3. Tự geocode postcode ở checkout để tính distance.
4. Chuyển area rule từ free-text sang postcode district hoặc delivery zone.
5. Tách COD rule thành bảng riêng nếu COD cần rule phức tạp hơn shipping fee.

## Tóm tắt quyết định thiết kế

- Admin cấu hình rule trong Shipping Fee.
- Backend là nguồn quyết định shipping fee, COD availability và final total.
- Cart chỉ hiển thị estimate.
- Checkout preview hiển thị con số backend tính.
- Place order backend tính lại một lần nữa.
- Client không hardcode VAT, shipping fee hoặc COD eligibility.
