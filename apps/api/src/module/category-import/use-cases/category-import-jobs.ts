import { CategoryImportMode } from '../types';

export interface CategoryImportCommitJobData {
  sessionId: string;
  selected_item_keys: string[];
  mode?: CategoryImportMode;
  create_missing_parents?: boolean;
}

export const CATEGORY_IMPORT_COMMIT_JOB_ID = (sessionId: string) =>
  `category-import:commit:${sessionId}`;
