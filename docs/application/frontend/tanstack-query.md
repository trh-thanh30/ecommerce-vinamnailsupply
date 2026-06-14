# 🔄 TanStack Query — Hướng dẫn chi tiết

TanStack Query (React Query) — thư viện quản lý **server state** tốt nhất cho React.

---

## Cài đặt & Setup

```tsx
// app/providers.tsx
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useState } from 'react';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 phút
            retry: 2,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
```

---

## `useQuery` — Fetch & cache data

```tsx
import { useQuery } from '@tanstack/react-query';
import { getUsers } from '@/services/user.service';

// Query keys nên là mảng có cấu trúc
export const userKeys = {
  all: () => ['users'] as const,
  list: (filters: UserFilters) => ['users', 'list', filters] as const,
  detail: (id: string) => ['users', 'detail', id] as const,
};

function UserList({ filters }: { filters: UserFilters }) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: userKeys.list(filters),
    queryFn: () => getUsers(filters),
    staleTime: 5 * 60 * 1000, // 5 phút
    enabled: !!filters, // chỉ fetch khi có filters
  });

  if (isLoading) return <Spinner />;
  if (isError) return <Error message={error.message} />;

  return <UserTable data={data} />;
}
```

---

## `useMutation` — Tạo/Cập nhật/Xóa data

```tsx
import { useMutation, useQueryClient } from '@tanstack/react-query';

function CreateUserForm() {
  const queryClient = useQueryClient();

  const { mutate, isPending, isError, error } = useMutation({
    mutationFn: (data: CreateUserDto) => createUser(data),

    onSuccess: (newUser) => {
      // Invalidate và refetch danh sách
      queryClient.invalidateQueries({ queryKey: userKeys.all() });

      // Hoặc cập nhật cache trực tiếp (optimistic)
      queryClient.setQueryData(userKeys.detail(newUser.id), newUser);
    },

    onError: (error) => {
      toast.error(error.message);
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        mutate({ name: 'John', email: 'john@example.com' });
      }}
    >
      <button disabled={isPending}>{isPending ? 'Đang tạo...' : 'Tạo người dùng'}</button>
    </form>
  );
}
```

---

## `useInfiniteQuery` — Infinite scroll / Load more

```tsx
const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
  queryKey: ['products', filters],
  queryFn: ({ pageParam = 1 }) => getProducts({ ...filters, page: pageParam }),
  getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.currentPage + 1 : undefined),
  initialPageParam: 1,
});

// Flatten pages
const products = data?.pages.flatMap((page) => page.items) ?? [];

return (
  <>
    {products.map((p) => (
      <ProductCard key={p.id} product={p} />
    ))}
    <button onClick={() => fetchNextPage()} disabled={!hasNextPage || isFetchingNextPage}>
      {isFetchingNextPage ? 'Đang tải...' : 'Tải thêm'}
    </button>
  </>
);
```

---

## Prefetching

```tsx
// Prefetch khi hover link
const queryClient = useQueryClient();

const prefetchUser = (id: string) => {
  queryClient.prefetchQuery({
    queryKey: userKeys.detail(id),
    queryFn: () => getUserById(id),
    staleTime: 10 * 1000,
  });
};

<Link href={`/users/${id}`} onMouseEnter={() => prefetchUser(id)}>
  Xem chi tiết
</Link>;
```

---

## Optimistic Updates

```tsx
const { mutate } = useMutation({
  mutationFn: updateProduct,

  onMutate: async (updatedProduct) => {
    await queryClient.cancelQueries({ queryKey: ['product', updatedProduct.id] });

    // Lưu state cũ
    const previous = queryClient.getQueryData(['product', updatedProduct.id]);

    // Cập nhật cache ngay lập tức
    queryClient.setQueryData(['product', updatedProduct.id], updatedProduct);

    return { previous }; // context để rollback
  },

  onError: (_err, _vars, context) => {
    // Rollback nếu lỗi
    queryClient.setQueryData(['product', context!.previous!.id], context!.previous);
  },

  onSettled: (data) => {
    // Sync lại với server
    queryClient.invalidateQueries({ queryKey: ['product', data!.id] });
  },
});
```

---

## Tóm tắt

| Hook               | Dùng cho                                 |
| ------------------ | ---------------------------------------- |
| `useQuery`         | GET data, auto cache + refetch           |
| `useMutation`      | POST/PUT/DELETE                          |
| `useInfiniteQuery` | Pagination vô hạn                        |
| `useQueryClient`   | Invalidate, prefetch, set cache thủ công |
