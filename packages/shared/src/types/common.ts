export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface ResponseMetadata {
  timestamp: string;
  version: string;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T, TMeta = ResponseMetadata> {
  data: T[];
  pagination: PaginationInfo;
  meta?: TMeta;
}

export interface CursorPaginationInfo {
  limit: number;
  total: number;
  nextCursor: string | null;
  hasNextPage: boolean;
}

export interface CursorPaginatedResponse<T, TMeta = ResponseMetadata> {
  data: T[];
  pagination: CursorPaginationInfo;
  meta?: TMeta;
}
