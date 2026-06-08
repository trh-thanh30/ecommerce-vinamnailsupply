# 🌪️ TanStack Virtual — Hướng dẫn chi tiết

TanStack Virtual giúp render **danh sách lớn** hiệu quả bằng cách chỉ render những phần tử hiện trên màn hình.

---

## Cài đặt

```bash
pnpm add @tanstack/react-virtual
```

---

## Virtual List (danh sách dọc)

```tsx
'use client';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useRef } from 'react';

export function VirtualList({ items }: { items: Item[] }) {
  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 56, // chiều cao ước lượng (px)
    overscan: 5, // render thêm 5 item ngoài viewport
  });

  return (
    <div ref={parentRef} className="h-[calc(100vh-100px)] overflow-auto">
      {/* Container tổng chiều cao ảo */}
      <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
        {virtualizer.getVirtualItems().map((virtualItem) => (
          <div
            key={virtualItem.key}
            style={{
              position: 'absolute',
              top: virtualItem.start,
              width: '100%',
              height: virtualItem.size,
            }}
          >
            <ItemRow item={items[virtualItem.index]} />
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

## Dynamic height (chiều cao không đều)

```tsx
const virtualizer = useVirtualizer({
  count: items.length,
  getScrollElement: () => parentRef.current,
  estimateSize: () => 80,
  // Đo chiều cao thực tế sau khi render
  measureElement: (el) => el?.getBoundingClientRect().height,
});

// Element phải có ref callback
{
  virtualizer.getVirtualItems().map((virtualItem) => (
    <div
      key={virtualItem.key}
      ref={virtualizer.measureElement} // tự đo
      data-index={virtualItem.index}
      style={{ position: 'absolute', top: virtualItem.start, width: '100%' }}
    >
      <DynamicCard item={items[virtualItem.index]} />
    </div>
  ));
}
```

---

## Virtual Grid (lưới 2 chiều)

```tsx
import { useVirtualizer } from '@tanstack/react-virtual';

export function VirtualGrid({ items, columns = 4 }: Props) {
  const parentRef = useRef<HTMLDivElement>(null);
  const rowCount = Math.ceil(items.length / columns);

  const rowVirtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 200, // chiều cao mỗi hàng
  });

  const columnVirtualizer = useVirtualizer({
    horizontal: true,
    count: columns,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 300, // chiều rộng mỗi cột
  });

  return (
    <div ref={parentRef} className="h-[calc(100vh-100px)] overflow-auto">
      <div
        style={{
          height: rowVirtualizer.getTotalSize(),
          width: columnVirtualizer.getTotalSize(),
          position: 'relative',
        }}
      >
        {rowVirtualizer.getVirtualItems().map((virtualRow) =>
          columnVirtualizer.getVirtualItems().map((virtualCol) => {
            const idx = virtualRow.index * columns + virtualCol.index;
            if (idx >= items.length) return null;
            return (
              <div
                key={`${virtualRow.key}-${virtualCol.key}`}
                style={{
                  position: 'absolute',
                  top: virtualRow.start,
                  left: virtualCol.start,
                  width: virtualCol.size,
                  height: virtualRow.size,
                }}
              >
                <ProductCard item={items[idx]} />
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}
```

---

## Kết hợp với TanStack Query + Infinite Scroll

```tsx
export function InfiniteProductList() {
  const parentRef = useRef<HTMLDivElement>(null);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['products'],
    queryFn: ({ pageParam = 1 }) => fetchProducts(pageParam),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    initialPageParam: 1,
  });

  const allItems = data?.pages.flatMap((p) => p.items) ?? [];

  const virtualizer = useVirtualizer({
    count: hasNextPage ? allItems.length + 1 : allItems.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 72,
    overscan: 5,
  });

  // Tự động fetch next page khi gần cuối
  useEffect(() => {
    const lastItem = virtualizer.getVirtualItems().at(-1);
    if (lastItem && lastItem.index >= allItems.length - 1 && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [virtualizer.getVirtualItems(), hasNextPage, isFetchingNextPage]);

  return (
    <div ref={parentRef} className="h-[calc(100vh-100px)] overflow-auto">
      <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
        {virtualizer.getVirtualItems().map((vItem) => (
          <div
            key={vItem.key}
            style={{ position: 'absolute', top: vItem.start, width: '100%', height: vItem.size }}
          >
            {vItem.index < allItems.length ? (
              <ProductRow item={allItems[vItem.index]} />
            ) : (
              <div>Đang tải thêm...</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

## Khi nào dùng Virtual?

| Số lượng items | Có nên dùng?                |
| -------------- | --------------------------- |
| < 100          | ❌ Không cần                |
| 100–500        | ⚠️ Tùy độ phức tạp của item |
| 500+           | ✅ Nên dùng                 |
| 5000+          | ✅ Bắt buộc                 |
