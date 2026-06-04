import { ProductImportColumnMapping } from '@/app/features/product-import/api/product-import.api';

export const MAPPING_FIELDS: Array<{ key: keyof ProductImportColumnMapping; label: string }> = [
  { key: 'product_key', label: 'Product key' },
  { key: 'name', label: 'Name' },
  { key: 'sku', label: 'Product SKU' },
  { key: 'brand_name', label: 'Brand' },
  { key: 'category_path', label: 'Category' },
  { key: 'description', label: 'Description' },
  { key: 'base_price', label: 'Base price' },
  { key: 'sale_price', label: 'Sale price' },
  { key: 'wholesale_price', label: 'Wholesale price' },
  { key: 'quantity', label: 'Quantity' },
  { key: 'main_image', label: 'Main image' },
  { key: 'gallery_images', label: 'Gallery images' },
  { key: 'tags', label: 'Tags' },
  { key: 'variant_key', label: 'Variant key' },
  { key: 'variant_name', label: 'Variant name' },
  { key: 'variant_sku', label: 'Variant SKU' },
  { key: 'variant_price', label: 'Variant price' },
  { key: 'option1_value', label: 'Option 1' },
  { key: 'option2_value', label: 'Option 2' },
  { key: 'option3_value', label: 'Option 3' },
];
