# Hướng dẫn sử dụng UI Components (`@repo/ui`)

## Tổng quan

Package `@repo/ui` (`packages/ui/`) chứa các UI component dùng chung (Shadcn UI) cho **tất cả** frontend apps trong monorepo — bao gồm `admin`, `main` và các app tương lai.

> **Nguyên tắc:** Component nào dùng chung ≥ 2 app → đặt vào `@repo/ui`. Component chỉ dùng cho 1 app → đặt trong `app/components/` của app đó.

---

## Cấu trúc thư mục

```
packages/ui/
├── src/
│   ├── lib/
│   │   └── utils.ts       # cn() — helper merge Tailwind classes
│   ├── button.tsx          # <Button> — variants, sizes, asChild
│   ├── input.tsx           # <Input> — styled input
│   ├── label.tsx           # <Label> — Radix accessible label
│   ├── card.tsx            # <Card>
│   └── ...                 # Thêm component mới tại đây
├── package.json
└── tsconfig.json
```

---

## Cách import

Mỗi component được export riêng theo tên file:

```tsx
import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
```

Import `cn` utility (nếu cần):

```tsx
import { cn } from '@repo/ui/lib/utils';
```

---

## Cách thêm component mới

### Bước 1: Tạo file trong `packages/ui/src/`

```tsx
// packages/ui/src/badge.tsx
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './lib/utils';

const badgeVariants = cva('inline-flex items-center rounded-full ...', {
  variants: {
    variant: {
      default: 'bg-primary text-primary-foreground',
      secondary: 'bg-secondary text-secondary-foreground',
      destructive: 'bg-destructive text-white',
      outline: 'border text-foreground',
    },
  },
  defaultVariants: { variant: 'default' },
});

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof badgeVariants>) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
```

### Bước 2: Sử dụng trong bất kỳ app nào

```tsx
import { Badge } from '@repo/ui/badge';

<Badge variant="secondary">Mới</Badge>;
```

> Không cần cập nhật `package.json` — export pattern `"./*": "./src/*.tsx"` tự động map tất cả file `.tsx` trong `src/`.

---

## Yêu cầu cài đặt cho app mới

Để một app sử dụng được `@repo/ui`, cần đảm bảo:

### 1. `package.json` — thêm dependency

```json
{
  "dependencies": {
    "@repo/ui": "workspace:*",
    "@repo/shared": "workspace:*"
  }
}
```

### 2. TailwindCSS 4 + PostCSS

```bash
pnpm add -D @tailwindcss/postcss postcss tailwindcss tw-animate-css --filter @repo/<app-name>
```

### 3. `postcss.config.mjs`

```js
/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};

export default config;
```

### 4. `globals.css` — import Tailwind + CSS variables

```css
@import 'tailwindcss';
@import 'tw-animate-css';

/* ... shadcn CSS variables (xem apps/admin/app/globals.css làm mẫu) */
```

### 5. `lib/utils.ts` — cn utility (local)

```ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

### 6. `components.json` — shadcn config (nếu muốn dùng CLI)

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "new-york",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "app/globals.css",
    "baseColor": "neutral",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  }
}
```

---

## Các component hiện có

| Component | Import            | Mô tả                                                                                                                           |
| :-------- | :---------------- | :------------------------------------------------------------------------------------------------------------------------------ |
| `Button`  | `@repo/ui/button` | Nút bấm — hỗ trợ variants (`default`, `destructive`, `outline`, `ghost`, `link`) và sizes (`xs`, `sm`, `default`, `lg`, `icon`) |
| `Input`   | `@repo/ui/input`  | Ô nhập liệu — hỗ trợ focus ring, invalid state, file input                                                                      |
| `Label`   | `@repo/ui/label`  | Nhãn — Radix accessible, tự động bind với input qua `htmlFor`                                                                   |
| `Card`    | `@repo/ui/card`   | Thẻ nội dung                                                                                                                    |

---

## Lưu ý

- **CSS variables bắt buộc** — Component sử dụng các biến như `--primary`, `--foreground`, `--ring`... Đảm bảo `globals.css` của app đã khai báo đầy đủ.
- **`'use client'`** — Các component có state/event (Button, Label) đã đánh dấu `'use client'`. Có thể dùng trực tiếp trong Server Components của Next.js.
- **Không duplicate** — Tránh tạo lại component đã có trong `@repo/ui` vào folder `components/ui` riêng của app.
