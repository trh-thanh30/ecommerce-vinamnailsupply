# 🪝 Custom Hooks — Hướng dẫn & Patterns

Custom hooks giúp tái sử dụng logic giữa các components. Rule quan trọng: **tên phải bắt đầu bằng `use`**.

---

## Principles

1. **Single responsibility** — mỗi hook làm một việc
2. **Composable** — hooks gọi hooks khác
3. **Testable** — không phụ thuộc vào UI
4. **Named with `use` prefix** — `useLocalStorage`, `useDebounce`

---

## `useLocalStorage` — Persistent state

```tsx
function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === 'undefined') return initial;
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : initial;
    } catch {
      return initial;
    }
  });

  const setStored = useCallback(
    (val: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const next = typeof val === 'function' ? (val as Function)(prev) : val;
        localStorage.setItem(key, JSON.stringify(next));
        return next;
      });
    },
    [key],
  );

  return [value, setStored] as const;
}

// Sử dụng
const [theme, setTheme] = useLocalStorage<'light' | 'dark'>('theme', 'light');
```

---

## `useDebounce` — Delay giá trị input

```tsx
function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

// Sử dụng
const [search, setSearch] = useState('');
const debouncedSearch = useDebounce(search, 500);

// Chỉ query khi ngừng gõ 500ms
const { data } = useQuery({
  queryKey: ['products', debouncedSearch],
  queryFn: () => searchProducts(debouncedSearch),
  enabled: debouncedSearch.length > 2,
});
```

---

## `useClickOutside` — Đóng dropdown/modal khi click ngoài

```tsx
function useClickOutside<T extends HTMLElement>(callback: () => void) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        callback();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [callback]);

  return ref;
}

// Sử dụng
const [open, setOpen] = useState(false);
const ref = useClickOutside<HTMLDivElement>(() => setOpen(false));

return (
  <div ref={ref} className="relative">
    <button onClick={() => setOpen(true)}>Mở menu</button>
    {open && <DropdownMenu />}
  </div>
);
```

---

## `useMediaQuery` — Responsive logic trong JS

```tsx
function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(query);
    setMatches(mq.matches);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [query]);

  return matches;
}

// Sử dụng
const isMobile = useMediaQuery('(max-width: 768px)');
const isDesktop = useMediaQuery('(min-width: 1024px)');
const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
```

---

## `useDisclosure` — Toggle state (modal, drawer, dropdown)

```tsx
function useDisclosure(initial = false) {
  const [isOpen, setIsOpen] = useState(initial);

  return {
    isOpen,
    open:   useCallback(() => setIsOpen(true), []),
    close:  useCallback(() => setIsOpen(false), []),
    toggle: useCallback(() => setIsOpen(v => !v), []),
  };
}

// Sử dụng
const modal = useDisclosure();
const drawer = useDisclosure();

<button onClick={modal.open}>Mở modal</button>
<Modal isOpen={modal.isOpen} onClose={modal.close}>...</Modal>
```

---

## `usePagination` — Quản lý phân trang

```tsx
function usePagination(total: number, pageSize = 10) {
  const [page, setPage] = useState(1);
  const totalPages = Math.ceil(total / pageSize);

  return {
    page,
    pageSize,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
    next: () => setPage((p) => Math.min(p + 1, totalPages)),
    prev: () => setPage((p) => Math.max(p - 1, 1)),
    goTo: (p: number) => setPage(Math.max(1, Math.min(p, totalPages))),
    reset: () => setPage(1),
    offset: (page - 1) * pageSize,
  };
}
```

---

## `useAsync` — Quản lý async state

```tsx
type AsyncState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: string };

function useAsync<T>() {
  const [state, setState] = useState<AsyncState<T>>({ status: 'idle' });

  const run = useCallback(async (promise: Promise<T>) => {
    setState({ status: 'loading' });
    try {
      const data = await promise;
      setState({ status: 'success', data });
      return data;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Lỗi không xác định';
      setState({ status: 'error', error });
      throw err;
    }
  }, []);

  const reset = useCallback(() => setState({ status: 'idle' }), []);

  return { ...state, run, reset };
}

// Sử dụng
const { status, data, error, run } = useAsync<User>();

const handleSubmit = () => run(userService.create(formData));
```

---

## `useForm` — Form management đơn giản

```tsx
function useForm<T extends Record<string, unknown>>(initial: T) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});

  const setValue = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setValue(e.target.name as keyof T, e.target.value as T[keyof T]);
    },
    [setValue],
  );

  const reset = useCallback(() => {
    setValues(initial);
    setErrors({});
  }, [initial]);

  return { values, errors, setErrors, setValue, handleChange, reset };
}
```

---

## Tóm tắt naming conventions

| Hook                               | Mô tả                      |
| ---------------------------------- | -------------------------- |
| `useXxx`                           | Hook tái sử dụng chung     |
| `useXxxQuery`                      | Fetch data với React Query |
| `useXxxMutation`                   | Mutate data                |
| `useXxxStore`                      | Jotai atom selector        |
| `useXxxForm`                       | Form state cụ thể          |
| `useXxxModal` / `useXxxDisclosure` | Toggle state               |
