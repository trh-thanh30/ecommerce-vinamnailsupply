import { http } from '@repo/shared';

export type CategoryImportIssue = {
  level: 'error' | 'warning';
  code: string;
  message: string;
  field?: string;
  row?: number;
};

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
  status: 'valid' | 'warning' | 'error';
  category: CategoryImportDraft;
  errors: CategoryImportIssue[];
  warnings: CategoryImportIssue[];
};

export type CategoryImportSession = {
  id: string;
  file_name: string;
  raw_file_name: string;
  created_at: string;
  updated_at: string;
  status: 'processing' | 'ready' | 'failed' | 'committed' | 'committing' | 'queued' | 'cancelled';
  progress: number;
  error?: string;
  headers: string[];
  mapping: CategoryImportColumnMapping;
  items: CategoryImportDraftItem[];
  summary: {
    total_rows: number;
    total_categories: number;
    selected_categories: number;
    valid_categories: number;
    warning_categories: number;
    error_categories: number;
  };
  commit_result?: {
    created: number;
    updated: number;
    skipped: number;
    failed: number;
    issues: CategoryImportIssue[];
  };
};

export type CategoryImportCommitPayload = {
  selected_item_keys: string[];
  mode: 'create_only' | 'upsert' | 'skip_existing';
  create_missing_parents: boolean;
};

export const categoryImportKeys = {
  all: ['category-import'] as const,
  session: (id: string) => [...categoryImportKeys.all, id] as const,
};

export const categoryImportApi = {
  createSession: async (file: File): Promise<CategoryImportSession> => {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await http.post<{ data: CategoryImportSession }>(
      '/category-import/sessions',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data.data;
  },

  getSession: async (id: string): Promise<CategoryImportSession> => {
    const { data } = await http.get<{ data: CategoryImportSession }>(
      `/category-import/sessions/${id}`,
    );
    return data.data;
  },

  updateMapping: async (
    id: string,
    mapping: CategoryImportColumnMapping,
  ): Promise<CategoryImportSession> => {
    const { data } = await http.post<{ data: CategoryImportSession }>(
      `/category-import/sessions/${id}/mapping`,
      { mapping },
    );
    return data.data;
  },

  updateSelection: async (
    id: string,
    selectedItemKeys: string[],
  ): Promise<CategoryImportSession> => {
    const { data } = await http.patch<{ data: CategoryImportSession }>(
      `/category-import/sessions/${id}/items-selection`,
      { selected_item_keys: selectedItemKeys },
    );
    return data.data;
  },

  commit: async (
    id: string,
    payload: CategoryImportCommitPayload,
  ): Promise<CategoryImportSession> => {
    const { data } = await http.post<{ data: CategoryImportSession }>(
      `/category-import/sessions/${id}/commit`,
      payload,
    );
    return data.data;
  },

  cancel: async (id: string): Promise<CategoryImportSession> => {
    const { data } = await http.post<{ data: CategoryImportSession }>(
      `/category-import/sessions/${id}/cancel`,
    );
    return data.data;
  },
};
