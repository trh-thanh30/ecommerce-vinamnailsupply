export interface WishItem {
  id: string;
  product_name: string;
  variant_name: string | null;
  price: number;
  wishlist_id: string;
  product_id: string;
  variant_id: string | null;
  added_at: string;
  product?: {
    images: string[];
    slug: string;
    category_id?: string;
    category_name?: string;
    brand_id?: string;
    brand_name?: string;
    view_count?: number;
    quantity?: number;
    is_featured?: boolean;
  };
  variant?: {
    image_url: string | null;
  };
}

export interface Wishlist {
  id: string;
  user_id: string | null;
  guest_id: string | null;
  created_at: string;
  updated_at: string;
  items: WishItem[];
}

export interface AddWishlistPayload {
  product_id: string;
  variant_id?: string;
}

export interface AddWishlistResponse {
  action: 'ADDED' | 'REMOVED';
  wishItem: WishItem | null;
}
