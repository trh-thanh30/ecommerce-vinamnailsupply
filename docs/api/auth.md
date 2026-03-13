# Auth API Routes

This document provides detailed information about the authentication API endpoints, including request/response formats, token management, and error codes.

---

## Ghi chú về Token

### ACCESS TOKEN

- **Vị trí**: Trả về trong body response.
- **Sử dụng**: Client lưu ở Authorization Header dưới dạng: `Authorization: Bearer <access_token>`.
- **Thời hạn**: 15 phút.
- **Mục đích**: Dùng để gọi các API cần bảo vệ hoặc yêu cầu đăng nhập.

### REFRESH TOKEN

- **Vị trí**: Trả về và lưu trong **HTTP-only Cookie** (server set qua `Set-Cookie`).
- **Sử dụng**: Dùng để lấy lại access token mới khi access token cũ hết hạn.
- **Thời hạn**: 7 ngày.
- **Lưu ý**: Không nên lưu trong `localStorage` hoặc `sessionStorage` để đảm bảo bảo mật.

---

## 1. Đăng ký tài khoản (Register)

### 1.1 Mô tả

| Thuộc tính      | Giá trị                          |
| :-------------- | :------------------------------- |
| **URL**         | `/auth/register`                 |
| **Phương thức** | `POST`                           |
| **Header**      | `Content-Type: application/json` |

### 1.2 Dữ liệu đầu vào

**JSON Schema:**

```json
{
  "username": "string",
  "email": "string",
  "password": "string",
  "confirmPassword": "string"
}
```

| Tên trường        | Kiểu   | Bắt buộc | Ghi chú                |
| :---------------- | :----- | :------: | :--------------------- |
| `username`        | string |    ✓     | Duy nhất               |
| `email`           | string |    ✓     | Email hợp lệ, duy nhất |
| `password`        | string |    ✓     | Tối thiểu 6 ký tự      |
| `confirmPassword` | string |    ✓     | Phải khớp với password |

### 1.3 Dữ liệu đầu ra

**Success Response (200 OK):**

```json
{
  "success": true,
  "meta": {
    "timestamp": "2025-09-09T04:32:19.574Z",
    "version": "v1"
  },
  "message": "Account registered successfully. Please check your email for verification."
}
```

**Error Responses:**

- **409 Conflict (Email/Username đã tồn tại):**

```json
{
  "success": false,
  "error": {
    "code": "EMAIL_ALREADY_EXISTS",
    "message": "An account with this email already exists"
  }
}
```

```json
{
  "success": false,
  "error": { "code": "USERNAME_ALREADY_EXISTS", "message": "Username is already taken" }
}
```

---

## 2. Đăng nhập (Login)

### 2.1 Mô tả

| Thuộc tính      | Giá trị                          |
| :-------------- | :------------------------------- |
| **URL**         | `/auth/login`                    |
| **Phương thức** | `POST`                           |
| **Header**      | `Content-Type: application/json` |

### 2.2 Dữ liệu đầu vào

**JSON Schema:**

```json
{
  "usernameOrEmail": "string",
  "password": "string"
}
```

| Tên trường        | Kiểu   | Bắt buộc | Ghi chú             |
| :---------------- | :----- | :------: | :------------------ |
| `usernameOrEmail` | string |    ✓     | Username hoặc Email |
| `password`        | string |    ✓     | Tối thiểu 6 ký tự   |

### 2.3 Dữ liệu đầu ra

**Success Response (200 OK):**

```json
{
  "success": true,
  "meta": { "timestamp": "...", "version": "v1" },
  "data": {
    "access_token": "eyJhbGciOiJIUzI1...",
    "user": {
      "id": "...",
      "email": "email@gmail.com",
      "username": "username",
      "role": "USER"
    }
  },
  "message": "Login successful"
}
```

**Error Responses:**

- **401 Unauthorized (Sai thông tin):**

```json
{
  "success": false,
  "error": { "code": "NOT_FOUND", "message": "Invalid email/username or password" }
}
```

- **403 Forbidden (Chưa verify email):**

```json
{
  "success": false,
  "error": { "code": "VALIDATION_ERROR", "message": "Please verify your email before logging in" }
}
```

---

## 3. Xác thực Email (Verify Email)

### 3.1 Mô tả

- **URL**: `/auth/verify-email`
- **Method**: `POST`
- **Body**:

```json
{
  "email": "string",
  "code": "string"
}
```

### 3.2 Dữ liệu đầu ra

- **Success (200)**: `Email verified successfully`
- **Error (422)**: `Invalid verification code` hoặc `Verification code has expired`
- **Error (404)**: `User not found`

---

## 4. Gửi lại email xác thực (Re-verify Email)

### 4.1 Mô tả

- **URL**: `/auth/reverify-email`
- **Method**: `POST`
- **Body**: `{ "email": "string" }`

### 4.2 Dữ liệu đầu ra

- **Success (200)**: `Verification email sent successfully`
- **Error (422)**: `Email is already verified`

---

## 5. Quên mật khẩu (Forgot Password)

### 5.1 Mô tả

- **URL**: `/auth/forgot-password`
- **Method**: `POST`
- **Body**: `{ "email": "string" }`

### 5.2 Dữ liệu đầu ra

- **Success (200)**: `Password reset email sent successfully`

---

## 6. Đặt lại mật khẩu (Reset Password)

### 6.1 Mô tả

- **URL**: `/auth/reset-password`
- **Method**: `POST`
- **Body**:

```json
{
  "resetToken": "string",
  "password": "string",
  "confirmPassword": "string"
}
```

### 6.2 Dữ liệu đầu ra

- **Success (200)**: `Password reset successfully`
- **Error (400)**: `Confirm password does match`
- **Error (422)**: `Invalid or expired reset token`

---

## 7. Đăng xuất (Logout)

### 7.1 Mô tả

- **URL**: `/auth/logout`
- **Method**: `POST`
- **Yêu cầu**: Cần Access Token ở Authorization Header.

### 7.2 Dữ liệu đầu ra

- **Success (200)**: `Logged out successfully`
- **Error (403)**: `Invalid or expired access token`

---

## 8. Lấy thông tin cá nhân (Profile)

### 8.1 Mô tả

- **URL**: `/auth/profile`
- **Method**: `GET`
- **Yêu cầu**: Cần Access Token ở Authorization Header.

### 8.2 Dữ liệu đầu ra

**Success Response (200 OK):**

```json
{
  "success": true,
  "data": {
    "id": "...",
    "email": "...",
    "username": "...",
    "role": "USER",
    "status": "ACTIVE"
  }
}
```

---

## 9. OAuth (Google)

### 9.1 OAuth Init

- **URL**: `/auth/init`
- **Method**: `GET`
- **Mô tả**: Server sẽ redirect người dùng sang trang đăng nhập Google.

### 9.2 OAuth Callback

- **URL**: `/auth/callback`
- **Method**: `GET`
- **Query Params**: `code`, `state`
- **Success Response**: Trả về `accessToken`, `refreshToken` và `user` info.
