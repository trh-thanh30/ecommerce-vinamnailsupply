# ⚛️ React Hooks — Hướng dẫn chi tiết

Tổng hợp tất cả React hooks quan trọng với ví dụ thực tế trong Next.js.

---

## 1. `useState` — Quản lý state cục bộ

```tsx
const [count, setCount] = useState(0);
const [user, setUser] = useState<User | null>(null);

// Cập nhật dựa trên giá trị trước
setCount((prev) => prev + 1);

// Lazy initializer (tính toán nặng)
const [data] = useState(() => parseExpensiveData());
```

> [!TIP]
> Dùng **functional update** `setCount(prev => prev + 1)` khi state mới phụ thuộc vào state cũ.

---

## 2. `useEffect` — Side effects

```tsx
// 1. Chạy sau mỗi render
useEffect(() => { ... });

// 2. Chạy một lần khi mount
useEffect(() => { fetchData(); }, []);

// 3. Chạy khi deps thay đổi
useEffect(() => {
  fetchUser(userId);
}, [userId]);

// 4. Cleanup function
useEffect(() => {
  const timer = setInterval(() => setTime(Date.now()), 1000);
  return () => clearInterval(timer); // cleanup
}, []);
```

> [!WARNING]
> Không dùng `useEffect` để fetch data trực tiếp trong production — hãy dùng **TanStack Query** thay thế.

---

## 3. `useLayoutEffect` — Đồng bộ DOM

```tsx
import { useLayoutEffect, useRef } from 'react';

const Tooltip = () => {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    // Chạy TRƯỚC khi browser vẽ lên màn hình
    // Dùng để đo kích thước DOM, tránh flicker
    const { width } = ref.current!.getBoundingClientRect();
    setWidth(width);
  }, []);

  return <div ref={ref}>...</div>;
};
```

> [!NOTE]
> `useLayoutEffect` chạy **đồng bộ** sau DOM update nhưng **trước** khi browser paint.  
> Dùng khi cần đọc/ghi DOM ngay lập tức (tooltip position, animation, scroll).

---

## 4. `useCallback` — Memoize functions

```tsx
const handleSubmit = useCallback(
  async (data: FormData) => {
    await submitForm(data);
  },
  [submitForm],
); // chỉ tạo lại khi submitForm thay đổi

// Dùng với React.memo để tránh re-render con
const Child = React.memo(({ onClick }: { onClick: () => void }) => (
  <button onClick={onClick}>Click</button>
));
```

> [!TIP]
> **Chỉ dùng `useCallback` khi:**
>
> - Hàm được truyền xuống component con dùng `React.memo`
> - Hàm là dependency của `useEffect` khác

---

## 5. `useMemo` — Memoize giá trị tính toán

```tsx
const sortedUsers = useMemo(() => users.sort((a, b) => a.name.localeCompare(b.name)), [users]);

const stats = useMemo(
  () => ({
    total: orders.length,
    revenue: orders.reduce((sum, o) => sum + o.amount, 0),
  }),
  [orders],
);
```

> [!WARNING]
> Đừng dùng `useMemo` cho mọi giá trị — chỉ khi tính toán **thực sự nặng** hoặc khi object/array reference cần ổn định.

---

## 6. `useRef` — Tham chiếu DOM & giá trị bất biến

```tsx
// Truy cập DOM element
const inputRef = useRef<HTMLInputElement>(null);
<input ref={inputRef} />
inputRef.current?.focus();

// Lưu giá trị không gây re-render
const timerRef = useRef<NodeJS.Timeout | null>(null);
timerRef.current = setTimeout(() => ..., 1000);

// Previous value pattern
const prevCountRef = useRef(count);
useEffect(() => { prevCountRef.current = count; }, [count]);
const prevCount = prevCountRef.current;
```

---

## 7. `useContext` — Chia sẻ state toàn cục

```tsx
// 1. Tạo context
const ThemeContext = createContext<'light' | 'dark'>('light');

// 2. Provider
export const ThemeProvider = ({ children }: PropsWithChildren) => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
};

// 3. Sử dụng
const theme = useContext(ThemeContext);
```

> [!TIP]
> Với admin dashboard phức tạp, nên dùng **Jotai** thay `useContext` để tránh re-render không cần thiết.

---

## 8. `useReducer` — State phức tạp

```tsx
type Action = { type: 'increment' } | { type: 'decrement' } | { type: 'reset' };

function reducer(state: number, action: Action): number {
  switch (action.type) {
    case 'increment':
      return state + 1;
    case 'decrement':
      return state - 1;
    case 'reset':
      return 0;
  }
}

const [count, dispatch] = useReducer(reducer, 0);
dispatch({ type: 'increment' });
```

---

## 9. `useTransition` — Non-urgent state updates

```tsx
const [isPending, startTransition] = useTransition();
const [query, setQuery] = useState('');

const handleSearch = (value: string) => {
  setQuery(value); // urgent: cập nhật input ngay

  startTransition(() => {
    setFilteredResults(filterData(value)); // non-urgent: defer lại
  });
};

return (
  <>
    <input onChange={(e) => handleSearch(e.target.value)} />
    {isPending ? <Spinner /> : <ResultList data={filteredResults} />}
  </>
);
```

> [!NOTE]
> Dùng `useTransition` khi cần **cập nhật UI nhập liệu mượt mà** trong khi tính toán nặng diễn ra (filter lớn, sort, navigation).

---

## 10. `useDeferredValue` — Defer rendering giá trị

```tsx
const [query, setQuery] = useState('');
const deferredQuery = useDeferredValue(query);

// Danh sách chỉ re-render khi browser rảnh
const results = useMemo(() => filterItems(deferredQuery), [deferredQuery]);

const isStale = query !== deferredQuery;
return (
  <div style={{ opacity: isStale ? 0.5 : 1 }}>
    <SearchResults items={results} />
  </div>
);
```

---

## 11. `useId` — Generate unique IDs

```tsx
const id = useId();
// Đảm bảo ID duy nhất giữa server và client (SSR safe)
return (
  <>
    <label htmlFor={id}>Email</label>
    <input id={id} type="email" />
  </>
);
```

---

## 12. `useImperativeHandle` — Expose API qua ref

```tsx
interface InputHandle {
  focus: () => void;
  clear: () => void;
}

const CustomInput = forwardRef<InputHandle, Props>((props, ref) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
    clear: () => {
      if (inputRef.current) inputRef.current.value = '';
    },
  }));

  return <input ref={inputRef} {...props} />;
});

// Sử dụng
const inputRef = useRef<InputHandle>(null);
inputRef.current?.focus();
```

---

## Tóm tắt khi nào dùng hook nào

| Hook                  | Khi nào dùng                                |
| --------------------- | ------------------------------------------- |
| `useState`            | State UI đơn giản                           |
| `useEffect`           | Subscribe events, timers, sync external     |
| `useLayoutEffect`     | Đọc/ghi DOM trước khi browser paint         |
| `useCallback`         | Memoize callback truyền xuống con           |
| `useMemo`             | Cache giá trị tính toán nặng                |
| `useRef`              | DOM access, giá trị không trigger re-render |
| `useContext`          | Chia sẻ state nhỏ (theme, locale)           |
| `useReducer`          | State object phức tạp nhiều action          |
| `useTransition`       | Defer heavy update, giữ UI mượt             |
| `useDeferredValue`    | Defer re-render con có giá trị cũ           |
| `useId`               | SSR-safe unique IDs cho form                |
| `useImperativeHandle` | Expose imperative API qua ref               |
