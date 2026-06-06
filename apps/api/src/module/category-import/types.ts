import {
  ImportIssue,
  ImportItemStatus,
  ImportRawRow,
  ImportSessionStatus,
} from 'app/common/importing/import.types';

export type CategoryImportMode = 'create_only' | 'upsert' | 'skip_existing';

export type CategoryImportColumnMapping = {
  category_key?: string;
  name?: string;
  slug?: string;
  parent_path?: string;
  full_path?: string;
  description?: string;
  image_url?: string;
  sort_order?: string;
  is_active?: string;
};

export type CategoryImportDraft = {
  name: string;
  slug?: string;
  parent_path?: string;
  full_path?: string;
  description?: string;
  image_url?: string;
  sort_order?: number;
  is_active?: boolean;
};

export type CategoryImportDraftItem = {
  key: string;
  row_number: number;
  selected: boolean;
  status: ImportItemStatus;
  category: CategoryImportDraft;
  errors: ImportIssue[];
  warnings: ImportIssue[];
};

export type CategoryImportSummary = {
  total_rows: number;
  total_categories: number;
  selected_categories: number;
  valid_categories: number;
  warning_categories: number;
  error_categories: number;
};

export type CategoryImportCommitOptions = {
  selected_item_keys: string[];
  mode: CategoryImportMode;
  create_missing_parents: boolean;
};

export type CategoryImportCommitResult = {
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  issues: ImportIssue[];
};

export type CategoryImportSession = {
  id: string;
  file_name: string;
  raw_file_name: string;
  created_at: string;
  updated_at: string;
  status: ImportSessionStatus;
  progress: number;
  error?: string;
  headers: string[];
  mapping: CategoryImportColumnMapping;
  rows: ImportRawRow[];
  items: CategoryImportDraftItem[];
  summary: CategoryImportSummary;
  commit_options?: CategoryImportCommitOptions;
  commit_result?: CategoryImportCommitResult;
};
