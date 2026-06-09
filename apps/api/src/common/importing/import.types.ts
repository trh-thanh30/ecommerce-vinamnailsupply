export type ImportRawRow = {
  row_number: number;
  values: Record<string, string>;
};

export type ImportIssueLevel = 'error' | 'warning';

export type ImportIssue = {
  level: ImportIssueLevel;
  code: string;
  message: string;
  field?: string;
  row?: number;
};

export type ImportItemStatus = 'valid' | 'warning' | 'error';

export type ImportSessionStatus =
  | 'processing'
  | 'ready'
  | 'failed'
  | 'committed'
  | 'committing'
  | 'cancelled'
  | 'queued';
