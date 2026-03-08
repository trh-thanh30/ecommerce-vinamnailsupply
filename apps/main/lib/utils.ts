import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Tự động tạo URL cho category từ tên
 * Ví dụ: "Nail Polish" -> "/product-category/nail-polish"
 */
export function getCategoryUrl(name: string) {
  const slug = name.toLowerCase().replace(/\s+/g, '-');
  return `/product-category/${slug}`;
}
