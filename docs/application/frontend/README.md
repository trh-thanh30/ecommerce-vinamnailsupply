# 📚 Frontend Documentation

Tài liệu kỹ thuật cho frontend của dự án ecommerce-base.  
Gồm hướng dẫn chi tiết về kiến trúc Admin Dashboard, React Hooks, TanStack, Tailwind CSS, Axios, Forms và Custom Hooks.

Quy tắc bố trí source dùng chung cho storefront và admin được định nghĩa tại
[`source-organization.md`](../source-organization.md). Các folder phân loại file
dùng tên số nhiều và toàn bộ test phải nằm trong `tests/`.

---

## 📖 Danh sách tài liệu

| File                                         | Nội dung                                                                                                                                               |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [admin-dashboard.md](./admin-dashboard.md)   | **Tổng quan Admin App**: kiến trúc, folder structure, conventions, auth flow, getting started                                                          |
| [react-hooks.md](./react-hooks.md)           | Tất cả React hooks: useState, useEffect, useMemo, useCallback, useTransition, useLayoutEffect, useRef, useContext, useReducer, useId, useDeferredValue |
| [tanstack-query.md](./tanstack-query.md)     | TanStack Query (React Query): useQuery, useMutation, useInfiniteQuery, QueryClient                                                                     |
| [tanstack-table.md](./tanstack-table.md)     | TanStack Table: useReactTable, columns, sorting, filtering, pagination                                                                                 |
| [tanstack-virtual.md](./tanstack-virtual.md) | TanStack Virtual: useVirtualizer, virtual scrolling                                                                                                    |
| [tailwindcss.md](./tailwindcss.md)           | Tailwind CSS v4: utility-first, responsive, dark mode, base tokens                                                                                     |
| [axios.md](./axios.md)                       | Axios: instance, interceptors, error handling, useAxios hook                                                                                           |
| [custom-hooks.md](./custom-hooks.md)         | Custom hooks: patterns, composition, best practices                                                                                                    |
| [form-validation.md](./form-validation.md)   | react-hook-form + Zod: useForm, useFieldArray, shadcn/ui integration, schema validation                                                                |

---

## 🔖 Stack overview

```
UI           : Next.js 16 + React 19
Styling      : Tailwind CSS v4 + shadcn/ui
State        : Jotai (global) + TanStack Query (server)
Forms        : react-hook-form + Zod
Tables       : TanStack Table
Virtual      : TanStack Virtual
HTTP         : Axios
```
