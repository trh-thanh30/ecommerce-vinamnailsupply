# 🌐 Axios — Hướng dẫn chi tiết

Axios — HTTP client mạnh mẽ với interceptors, type-safe, và error handling nhất quán.

---

## Tạo Axios Instance

```ts
// lib/axios.ts
import axios from 'axios';

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1',
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true, // gửi cookie JWT tự động
});
```

---

## Request Interceptor — Thêm Auth Token

```ts
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

---

## Response Interceptor — Error Handling + Token Refresh

```ts
let isRefreshing = false;
let failedQueue: { resolve: Function; reject: Function }[] = [];

apiClient.interceptors.response.use(
  (response) => response.data, // auto-unwrap

  async (error) => {
    const original = error.config;

    if (error.response?.status === 401 && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => failedQueue.push({ resolve, reject })).then(
          (token) => {
            original.headers.Authorization = `Bearer ${token}`;
            return apiClient(original);
          },
        );
      }

      original._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post('/auth/refresh', {}, { withCredentials: true });
        const token = data.access_token;
        localStorage.setItem('access_token', token);
        failedQueue.forEach((p) => p.resolve(token));
        failedQueue = [];
        original.headers.Authorization = `Bearer ${token}`;
        return apiClient(original);
      } catch (err) {
        failedQueue.forEach((p) => p.reject(err));
        failedQueue = [];
        window.location.href = '/login';
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(new Error(error.response?.data?.message ?? error.message));
  },
);
```

---

## Service Layer (type-safe)

```ts
// services/user.service.ts
export const userService = {
  getAll: (params?: { page?: number; limit?: number }) =>
    apiClient.get<PaginatedResponse<User>>('/users', { params }),

  getById: (id: string) => apiClient.get<User>(`/users/${id}`),

  create: (data: CreateUserDto) => apiClient.post<User>('/users', data),

  update: (id: string, data: Partial<User>) => apiClient.put<User>(`/users/${id}`, data),

  delete: (id: string) => apiClient.delete<void>(`/users/${id}`),

  // Upload file với progress
  upload: (file: File, onProgress?: (pct: number) => void) => {
    const form = new FormData();
    form.append('file', file);
    return apiClient.post<{ url: string }>('/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
    });
  },
};
```

---

## Kết hợp với TanStack Query

```tsx
// hooks/use-users.ts
export const userKeys = {
  all: () => ['users'] as const,
  list: (p: object) => ['users', 'list', p] as const,
  detail: (id: string) => ['users', id] as const,
};

export function useUsers(params?: { page?: number }) {
  return useQuery({
    queryKey: userKeys.list(params ?? {}),
    queryFn: () => userService.getAll(params),
  });
}

export function useDeleteUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: userService.delete,
    onSuccess: () => client.invalidateQueries({ queryKey: userKeys.all() }),
  });
}
```

---

## Custom `useAxios` hook (cho one-off calls)

```tsx
export function useAxios<T>() {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const execute = useCallback(async (config: AxiosRequestConfig) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await apiClient.request<T>(config);
      setData(result as T);
      return result as T;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi không xác định';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { data, isLoading, error, execute };
}
```

---

## Tóm tắt

| Tình huống                 | Cách dùng                             |
| -------------------------- | ------------------------------------- |
| Fetch + cache              | `useQuery` + `userService.getAll`     |
| Mutation (POST/PUT/DELETE) | `useMutation` + service method        |
| One-off imperative call    | `useAxios` hook                       |
| Upload file                | `userService.upload` với `onProgress` |
| Auth token                 | Request interceptor tự động           |
| Token hết hạn              | Response interceptor tự refresh       |
