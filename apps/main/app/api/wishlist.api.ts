import { http, type ApiResponse } from '@repo/shared';
import { type Wishlist, type AddWishlistPayload, type AddWishlistResponse } from '@repo/shared';

export const wishlistApi = {
  /**
   * Add or remove an item from the wishlist (toggle)
   */
  addItem: async (payload: AddWishlistPayload) => {
    const response = await http.post<ApiResponse<AddWishlistResponse>>('/wishlist', payload);
    return response.data;
  },

  /**
   * Fetch the current wishlist
   */
  getWishlist: async () => {
    const response = await http.get<ApiResponse<Wishlist>>('/wishlist');
    return response.data;
  },

  /**
   * Remove all items from the wishlist
   */
  clearWishlist: async () => {
    const response = await http.delete<ApiResponse<boolean>>('/wishlist');
    return response.data;
  },

  /**
   * Merge guest wishlist into user wishlist after login
   */
  mergeWishlist: async () => {
    const response = await http.post<ApiResponse<boolean>>('/wishlist/merge');
    return response.data;
  },
};
