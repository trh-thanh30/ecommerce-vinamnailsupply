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
/**
 * Định dạng giá tiền
 * Chuyển đổi từ cents (string/number) sang decimal string với 2 chữ số sau dấu phẩy
 * Ví dụ: "3000" -> "30.00", 12.95 -> "12.95"
 */
export function formatPrice(price: string | number): string {
  const numericPrice = typeof price === 'string' ? parseFloat(price) : price;

  // Nếu giá trị > 1000 và là số nguyên, có khả năng cao là đơn vị cents (từ mock data)
  if (typeof price === 'string' && !price.includes('.') && numericPrice >= 100) {
    return (numericPrice / 100).toFixed(2);
  }

  return numericPrice.toFixed(2);
}
