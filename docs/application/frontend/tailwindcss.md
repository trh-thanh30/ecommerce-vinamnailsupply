# 🎨 Tailwind CSS v4 — Hướng dẫn chi tiết

Tailwind CSS v4 với cách dùng CSS-first (không cần `tailwind.config.js`).

---

## Cài đặt (Next.js)

```css
/* app/globals.css */
@import 'tailwindcss';
```

```js
// postcss.config.mjs
export default {
  plugins: { '@tailwindcss/postcss': {} },
};
```

---

## Utility-first basics

```tsx
// Layout
<div className="flex items-center justify-between gap-4 p-6">
<div className="grid grid-cols-3 gap-4">
<div className="w-full max-w-lg mx-auto">

// Spacing
<div className="p-4 px-6 py-2 mt-4 mb-8 space-y-4">

// Typography
<h1 className="text-3xl font-bold text-gray-900 leading-tight tracking-tight">
<p className="text-sm text-muted-foreground line-clamp-2">

// Colors
<div className="bg-primary text-primary-foreground border border-border">
<span className="text-destructive bg-destructive/10">
```

---

## Responsive Design

```tsx
// Mobile-first: prefix md:, lg:, xl:, 2xl:
<div className="
  grid grid-cols-1       // mobile: 1 cột
  md:grid-cols-2         // tablet: 2 cột
  lg:grid-cols-3         // desktop: 3 cột
  xl:grid-cols-4         // large: 4 cột
">

// Sidebar layout
<aside className="
  fixed inset-y-0 left-0 z-50   // mobile: overlay
  md:relative md:flex            // desktop: sidebar cố định
  w-64
">
```

---

## Dark Mode

```tsx
// Cấu hình class-based dark mode
// globals.css
@custom-variant dark (&:is(.dark *));

// Sử dụng trong component
<div className="bg-white dark:bg-gray-900 text-gray-900 dark:text-white">
<button className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-400 dark:hover:bg-blue-500">

// Toggle
const toggleDark = () => document.documentElement.classList.toggle('dark');
```

---

## CSS Variables / Custom Tokens (shadcn/ui pattern)

```css
/* globals.css */
:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --radius: 0.625rem;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
  --radius-md: calc(var(--radius) - 2px);
}
```

```tsx
// Sử dụng token
<div className="bg-background text-foreground">
<button className="bg-primary text-primary-foreground rounded-md">
```

---

## Hover, Focus, Group

```tsx
// Hover
<button className="bg-gray-100 hover:bg-gray-200 hover:shadow-md transition-all">

// Focus (accessibility)
<input className="outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">

// Group hover (hover vào parent, style child)
<div className="group flex items-center gap-2">
  <span>Text</span>
  <ChevronRight className="opacity-0 group-hover:opacity-100 transition-opacity" />
</div>

// Peer (sibling selector)
<input id="email" className="peer" />
<label htmlFor="email" className="peer-focus:text-primary">Email</label>
```

---

## Animations

```tsx
// Built-in
<div className="animate-spin">    {/* loading spinner */}
<div className="animate-pulse">   {/* skeleton loading */}
<div className="animate-bounce">  {/* attention */}
<div className="animate-ping">    {/* notification dot */}

// Transition
<div className="transition-all duration-300 ease-in-out">
<div className="transition-colors duration-200">

// Custom keyframe (tw-animate-css từ shadcn)
<div className="animate-in fade-in slide-in-from-top-4 duration-300">
<div className="animate-out fade-out slide-out-to-right-4">
```

---

## Conditional classes với `cn()`

```tsx
import { cn } from '@/lib/utils'; // clsx + tailwind-merge

// Pattern chuẩn
<button
  className={cn(
    'px-4 py-2 rounded-md font-medium transition-colors',
    'bg-primary text-primary-foreground hover:bg-primary/90',
    {
      'opacity-50 cursor-not-allowed': disabled,
      'w-full': fullWidth,
    },
    className // prop từ ngoài
  )}
>

// Variant pattern (class-variance-authority)
import { cva } from 'class-variance-authority';

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-md font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        destructive: 'bg-destructive text-white hover:bg-destructive/90',
        outline: 'border border-input bg-transparent hover:bg-accent',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-6 text-base',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

// Sử dụng
<button className={buttonVariants({ variant: 'outline', size: 'sm' })}>
```

---

## Common Utility Patterns

```tsx
// Card
<div className="rounded-xl border bg-card p-6 shadow-sm">

// Flex center
<div className="flex items-center justify-center min-h-screen">

// Truncate text
<p className="truncate">               // 1 dòng
<p className="line-clamp-2">          // 2 dòng

// Scrollable
<div className="overflow-auto max-h-96 scroll-smooth">

// Sticky header
<header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur">

// Full page layout
<div className="flex h-screen">
  <aside className="w-64 shrink-0 border-r">Sidebar</aside>
  <main className="flex-1 overflow-auto p-6">Content</main>
</div>
```
