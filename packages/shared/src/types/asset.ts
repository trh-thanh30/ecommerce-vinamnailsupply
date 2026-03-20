export type AssetType = 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT' | 'THUMBNAIL' | 'BANNER' | 'OTHER';
export type AssetAccessType = 'PUBLIC' | 'PRIVATE' | 'PROTECTED';

export interface Asset {
  id: string;
  original_name: string;
  filename: string;
  mime_type: string;
  size: number;
  path: string;
  url: string;
  access_type: AssetAccessType;
  type: AssetType;
  uploaded_by_id: string | null;
  folder: string | null;
  metadata: Record<string, unknown>;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface ListAssetsParams {
  page?: number;
  limit?: number;
  uploadedById?: string;
  type?: AssetType;
  accessType?: AssetAccessType;
  folder?: string;
}
