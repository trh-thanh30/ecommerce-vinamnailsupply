# Hệ thống Xác thực (Authentication)

## Tổng quan

Backend sử dụng **JWT (JSON Web Token)** với cơ chế **access token + refresh token** để xác thực người dùng. Tất cả route đều yêu cầu auth mặc định thông qua global `JwtAuthGuard` — route công khai phải được đánh dấu bằng `@Public()`.

---

## Flow xác thực

```
┌──────────┐   POST /api/v1/auth/login    ┌───────────────┐
│  Client  │ ─────────────────────────── ▶│  AuthController│
└──────────┘  { email, password }         └───────┬───────┘
                                                  │
                                          AuthService.login()
                                                  │
                                    ┌─────────────▼──────────────┐
                                    │ 1. Lookup user by email    │
                                    │ 2. Verify password (argon2)│
                                    │ 3. Generate tokens         │
                                    │    - access  (15m)         │
                                    │    - refresh (7d)          │
                                    │ 4. Store refresh in DB/    │
                                    │    cookie                  │
                                    └─────────────┬──────────────┘
                                                  │
                                    ◀─────────────┘
                              { accessToken, refreshToken }


─────── Subsequent Requests ────────

┌──────────┐   GET /api/v1/...            ┌───────────────┐
│  Client  │ ─────────────────────────── ▶│  JwtAuthGuard │
└──────────┘  Authorization: Bearer <at>  └───────┬───────┘
                                                  │ verify JWT
                                          ┌───────▼───────┐
                                          │ Attach user to │
                                          │ request object │
                                          └───────┬───────┘
                                                  │
                                          ┌───────▼───────┐
                                          │  RolesGuard   │
                                          │  check role   │
                                          └───────┬───────┘
                                                  │
                                          ┌───────▼───────┐
                                          │   Controller  │
                                          └───────────────┘


─────── Token Refresh ───────────────

┌──────────┐   POST /api/v1/auth/refresh  ┌───────────────────┐
│  Client  │ ─────────────────────────── ▶│ JwtRefreshGuard   │
└──────────┘  { refreshToken }             └─────────┬─────────┘
                                                     │ verify refresh JWT
                                           ┌─────────▼──────────┐
                                           │ Issue new access +  │
                                           │ refresh token pair  │
                                           └─────────┬──────────┘
                                                     │
                                          ◀──────────┘
                                     { accessToken, refreshToken }
```

---

## Endpoints

| Method | Path                    | Auth          | Mô tả                                |
| ------ | ----------------------- | ------------- | ------------------------------------ |
| `POST` | `/api/v1/auth/register` | Public        | Đăng ký tài khoản mới                |
| `POST` | `/api/v1/auth/login`    | Public        | Đăng nhập, nhận tokens               |
| `POST` | `/api/v1/auth/refresh`  | Refresh Token | Làm mới access token                 |
| `POST` | `/api/v1/auth/logout`   | JWT           | Đăng xuất, vô hiệu hoá refresh token |
| `GET`  | `/api/v1/auth/me`       | JWT           | Thông tin user hiện tại              |

---

## Cấu trúc module

```
module/auth/
├── auth.module.ts
├── controller/
│   └── auth.controller.ts
├── service/
│   ├── auth.service.ts         ← Xử lý đăng ký, đăng nhập
│   └── auth-token.service.ts   ← Generate & verify JWT
├── dto/
│   ├── register.dto.ts
│   └── login.dto.ts
├── strategy/
│   ├── jwt.strategy.ts         ← Xác thực access token
│   └── jwt-refresh.strategy.ts ← Xác thực refresh token
└── guard/
    └── jwt-refresh.guard.ts    ← Guard cho refresh endpoint
```

---

## JWT Token Structure

### Access Token (15 phút)

```json
{
  "sub": "user-id",
  "email": "user@example.com",
  "roles": ["user"],
  "iat": 1700000000,
  "exp": 1700000900
}
```

### Refresh Token (7 ngày)

```json
{
  "sub": "user-id",
  "jti": "unique-token-id",
  "iat": 1700000000,
  "exp": 1700604800
}
```

---

## Password Hashing

Backend ưu tiên dùng **Argon2** (hiện đại, bảo mật hơn bcrypt):

```typescript
// Hash password khi đăng ký
import * as argon2 from 'argon2';

const hash = await argon2.hash(password);

// Verify khi đăng nhập
const isValid = await argon2.verify(storedHash, inputPassword);
```

`bcryptjs` được giữ lại làm fallback. Số vòng hash bcrypt cấu hình qua `BCRYPT_ROUNDS` (default: 12).

---

## Sử dụng trong Controller

### Route yêu cầu Auth (mặc định)

```typescript
@Controller('orders')
export class OrderController {
  @Get() // ← JWT required by default
  findAll(@CurrentUser() user: User) {
    return this.orderService.findAll(user.id);
  }
}
```

### Route công khai

```typescript
import { Public } from 'common/decorators';

@Controller('auth')
export class AuthController {
  @Public() // ← Bỏ qua JWT check
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
```

### Route yêu cầu Role cụ thể

```typescript
import { Roles } from 'common/decorators';

@Roles('admin')                   // ← Chỉ cho phép admin
@Delete(':id')
remove(@Param('id') id: string) {
  return this.userService.remove(id);
}
```

---

## HTTP Headers

### Gửi Access Token

```
Authorization: Bearer <access_token>
```

### Cookie (Refresh Token)

Refresh token có thể được lưu trong cookie `HttpOnly` để bảo mật:

```
Set-Cookie: refresh_token=<rt>; HttpOnly; Secure; SameSite=Strict
```

---

## Rate Limiting trên Auth Endpoints

Auth endpoints được bảo vệ bởi `ThrottlerGuard` (global):

- Default: **100 request / 60 giây** per IP
- Cấu hình qua `RATE_LIMIT_TTL` và `RATE_LIMIT_MAX`

Để áp dụng limit khác cho login:

```typescript
import { Throttle } from '@nestjs/throttler';

@Throttle({ default: { limit: 5, ttl: 60000 } }) // 5 requests/phút
@Post('login')
login() { ... }
```

---

## Email Verification

Sau khi đăng ký, user nhận email xác thực qua module `verification`:

```
module/verification/    ← Xử lý OTP / token xác thực email
```

Flow:

1. User đăng ký → `AuthService` tạo user với `emailVerified: false`
2. `EmailService` gửi email kèm verification token
3. User click link → `VerificationController` kiểm tra token
4. Update `emailVerified: true`
