import { http } from '@repo/shared';

export interface AddCartItemDto {
  product_id: string;
  variant_id?: string;
  quantity: number;
}

export interface UpdateCartItemDto {
  quantity: number;
}

export const cartApi = {
  getCart: async () => {
    const response = await http.get('/cart');
    console.log(response.data.data);
    return response.data.data;
  },

  addItem: async (data: AddCartItemDto) => {
    const response = await http.post('/cart/add', data);
    return response.data.data;
  },

  updateItem: async (id: string, data: UpdateCartItemDto) => {
    const response = await http.patch(`/cart/item/${id}`, data);
    return response.data.data;
  },

  removeItem: async (id: string) => {
    const response = await http.delete(`/cart/item/${id}`);
    return response.data.data;
  },

  mergeCart: async () => {
    const response = await http.post('/cart/merge');
    return response.data.data;
  },
};
