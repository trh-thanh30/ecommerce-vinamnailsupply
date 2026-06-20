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
 * Chuyển đổi từ giá trị (string/number) sang decimal string với 2 chữ số sau dấu phẩy
 * Ví dụ: "3000" (cents) -> "30.00", 12.95 -> "12.95"
 */
export function formatPrice(price: string | number | null | undefined): string {
  if (price === null || price === undefined) return '0.00';

  let numericPrice = typeof price === 'string' ? parseFloat(price) : price;

  if (isNaN(numericPrice)) return '0.00';

  // Nếu giá trị > 100 và là số nguyên dạng string, có khả năng cao là đơn vị cents (từ mock data)
  if (typeof price === 'string' && !price.includes('.') && numericPrice >= 100) {
    numericPrice = numericPrice / 100;
  }

  const roundedPrice = Math.ceil(Math.round(numericPrice * 1e9) / 1e7) / 100;
  return roundedPrice.toFixed(2);
}

/**
 * Định dạng tiền tệ Bảng Anh (GBP)
 */
export function formatGBP(price: string | number | null | undefined): string {
  return `£${formatPrice(price)}`;
}

/**
 * Trả về các class grid/flex dựa trên số lượng cột (gridCols)
 * Dùng cho các view danh sách sản phẩm (Wishlist, Category, v.v.)
 */
export const getGridClasses = (gridCols: number) => {
  if (gridCols === 1) return 'flex flex-col gap-0';

  return cn(
    'grid gap-4 md:gap-6',
    gridCols === 2 && 'grid-cols-2',
    gridCols === 3 && 'grid-cols-2 md:grid-cols-3',
    gridCols === 4 && 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
    gridCols === 5 && 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5',
    gridCols === 6 && 'grid-cols-2 md:grid-cols-3 lg:grid-cols-6',
  );
};
