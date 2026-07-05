import { LucideIcon, Info, BadgeDollarSign, Ruler, Network, Boxes, Images } from 'lucide-react';

export interface ExportField {
  key: string;
  label: string;
}

export interface ExportFieldGroup {
  title: string;
  icon: LucideIcon;
  fields: ExportField[];
}

export const EXPORT_FIELD_GROUPS: ExportFieldGroup[] = [
  {
    title: 'Basic Info',
    icon: Info,
    fields: [
      { key: 'name', label: 'Product Name' },
      { key: 'sku', label: 'SKU' },
      { key: 'barcode', label: 'Barcode' },
      { key: 'status', label: 'Status' },
      { key: 'is_featured', label: 'Is Featured' },
      { key: 'created_at', label: 'Created At' },
      { key: 'updated_at', label: 'Updated At' },
    ],
  },
  {
    title: 'Pricing & Stats',
    icon: BadgeDollarSign,
    fields: [
      { key: 'base_price', label: 'Base Price' },
      { key: 'sale_price', label: 'Sale Price' },
      { key: 'wholesale_price', label: 'Wholesale Price' },
      { key: 'cost_price', label: 'Cost Price' },
      { key: 'quantity', label: 'Quantity' },
      { key: 'sold_count', label: 'Sold Count' },
      { key: 'view_count', label: 'View Count' },
      { key: 'avg_rating', label: 'Average Rating' },
      { key: 'review_count', label: 'Review Count' },
    ],
  },
  {
    title: 'Physical Info',
    icon: Ruler,
    fields: [
      { key: 'weight', label: 'Weight' },
      { key: 'length', label: 'Length' },
      { key: 'width', label: 'Width' },
      { key: 'height', label: 'Height' },
      { key: 'parcel_type', label: 'Parcel Type' },
      { key: 'is_physical', label: 'Is Physical' },
      { key: 'is_liquid', label: 'Is Liquid' },
      { key: 'is_big_size', label: 'Is Big Size' },
      { key: 'is_flammable', label: 'Is Flammable' },
      { key: 'no_free_shipping', label: 'No Free Shipping' },
    ],
  },
  {
    title: 'Relations & Extended',
    icon: Network,
    fields: [
      { key: 'category_name', label: 'Category Name' },
      { key: 'category_path', label: 'Category Path' },
      { key: 'category_slug', label: 'Category Slug' },
      { key: 'brand_name', label: 'Brand Name' },
      { key: 'brand_slug', label: 'Brand Slug' },
      { key: 'tax_category_name', label: 'Tax Category Name' },
      { key: 'tax_category_code', label: 'Tax Category Code' },
      { key: 'tax_category_rate', label: 'Tax Rate' },
      { key: 'tags', label: 'Tags' },
    ],
  },
  {
    title: 'Media',
    icon: Images,
    fields: [
      { key: 'main_image', label: 'Main Image' },
      { key: 'gallery_images', label: 'Gallery Images' },
    ],
  },
  {
    title: 'Inventory & Variants',
    icon: Boxes,
    fields: [
      { key: 'warehouse_loc', label: 'Warehouse Location' },
      { key: 'inventory_min_quantity', label: 'Min Stock Warning' },
      { key: 'inventory_is_tracking', label: 'Track Inventory' },
      { key: 'variants_count', label: 'Variants Count' },
      { key: 'variants_list', label: 'Variants List' },
    ],
  },
];

export const DEFAULT_EXPORT_FIELDS = [
  'name',
  'sku',
  'category_path',
  'brand_name',
  'base_price',
  'quantity',
  'status',
  'created_at',
];
