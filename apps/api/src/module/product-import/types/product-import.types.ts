export type ProductImportIssueLevel = 'error' | 'warning';

export type ProductImportItemStatus = 'valid' | 'warning' | 'error';

export type ProductImportMode = 'create_only' | 'upsert' | 'skip_existing';
export type ProductImportSessionStatus =
  | 'queued'
  | 'processing'
  | 'ready'
  | 'committing'
  | 'cancelled'
  | 'failed'
  | 'committed';

export type ProductImportColumnMapping = {
  product_key?: string;
  name?: string;
  slug?: string;
  sku?: string;
  barcode?: string;
  brand_name?: string;
  category_path?: string;
  description?: string;
  short_desc?: string;
  base_price?: string;
  sale_price?: string;
  wholesale_price?: string;
  cost_price?: string;
  quantity?: string;
  weight?: string;
  is_physical?: string;
  length?: string;
  width?: string;
  height?: string;
  parcel_type?: string;
  is_liquid?: string;
  is_big_size?: string;
  is_flammable?: string;
  no_free_shipping?: string;
  status?: string;
  is_featured?: string;
  is_tracking?: string;
  min_quantity?: string;
  warehouse_loc?: string;
  main_image?: string;
  gallery_images?: string;
  tags?: string;
  variant_key?: string;
  variant_name?: string;
  variant_sku?: string;
  variant_price?: string;
  option1_name?: string;
  option1_value?: string;
  option2_name?: string;
  option2_value?: string;
  option3_name?: string;
  option3_value?: string;
};

export type ProductImportIssue = {
  level: ProductImportIssueLevel;
  code: string;
  message: string;
  field?: string;
  row?: number;
};

export type ProductImportVariantDraft = {
  key: string;
  row_number: number;
  name: string;
  sku?: string;
  barcode?: string;
  price?: number;
  wholesale_price?: number;
  cost_price?: number;
  weight?: number;
  length?: number;
  width?: number;
  height?: number;
  attributes: Record<string, string>;
  image_url?: string;
  quantity?: number;
  min_quantity?: number;
  is_tracking?: boolean;
  is_active: boolean;
};

export type ProductImportProductDraft = {
  name: string;
  slug?: string;
  sku?: string;
  barcode?: string;
  brand_id?: string;
  brand_name?: string;
  category_id?: string;
  category_path?: string;
  description?: string;
  short_desc?: string;
  base_price?: number;
  sale_price?: number;
  wholesale_price?: number;
  cost_price?: number;
  quantity?: number;
  weight?: number;
  is_physical?: boolean;
  length?: number;
  width?: number;
  height?: number;
  parcel_type?: 'LETTER' | 'LARGE_LETTER' | 'SMALL_PARCEL';
  is_liquid?: boolean;
  is_big_size?: boolean;
  is_flammable?: boolean;
  no_free_shipping?: boolean;
  status?: 'ACTIVE' | 'INACTIVE' | 'DRAFT' | 'ARCHIVED';
  is_featured?: boolean;
  is_tracking?: boolean;
  min_quantity?: number;
  warehouse_loc?: string;
  images: string[];
  tag_ids?: string[];
  tags: string[];
};

export type ProductImportDraftItem = {
  key: string;
  row_numbers: number[];
  selected: boolean;
  manually_edited?: boolean;
  resolved_error?: boolean;
  status: ProductImportItemStatus;
  product: ProductImportProductDraft;
  variants: ProductImportVariantDraft[];
  errors: ProductImportIssue[];
  warnings: ProductImportIssue[];
};

export type ProductImportRawRow = {
  row_number: number;
  values: Record<string, string>;
};

export type ProductImportSession = {
  id: string;
  file_name: string;
  raw_file_name: string;
  created_at: string;
  updated_at: string;
  status: ProductImportSessionStatus;
  progress: number;
  error?: string;
  headers: string[];
  mapping: ProductImportColumnMapping;
  rows: ProductImportRawRow[];
  items: ProductImportDraftItem[];
  summary: ProductImportSummary;
  commit_options?: ProductImportCommitOptions;
  commit_result?: ProductImportCommitResult;
  commit_started_at?: string;
};

export type ProductImportSummary = {
  total_rows: number;
  total_products: number;
  selected_products: number;
  valid_products: number;
  warning_products: number;
  error_products: number;
};

export type ProductImportCommitOptions = {
  selected_item_keys: string[];
  mode: ProductImportMode;
  create_missing_brand: boolean;
  create_missing_category: boolean;
  replace_catalog?: boolean;
  default_tax_category_id?: string;
  commit_started_at?: string;
};

export type ProductImportCommitResult = {
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  archived: number;
  issues: ProductImportIssue[];
};

export type ProductImportParseJobData = {
  type: 'parse';
  sessionId: string;
};

export type ProductImportCommitJobData = {
  type: 'commit';
  sessionId: string;
  dto: ProductImportCommitOptions;
};

export type ProductImportJobData =
  | ProductImportParseJobData
  | ProductImportCommitJobData;
