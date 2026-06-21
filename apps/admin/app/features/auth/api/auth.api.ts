import type { LoginFormValues } from '@/app/schema/login.schema';
import { http, tokenStore } from '@repo/shared';
import type {
  AdminChangePasswordFormValues,
  AdminProfileFormValues,
} from '@/app/schema/settings.schema';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AdminUser {
  id: string;
  email: string;
  username: string;
  full_name?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
  role: 'ADMIN' | 'STAFF';
  customer_tier?: string;
  status?: string;
  is_verified?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface LoginResponse {
  data: {
    access_token: string;
    user: AdminUser;
  };
}

// ─── API ──────────────────────────────────────────────────────────────────────

export const authApi = {
  login: async (payload: LoginFormValues): Promise<LoginResponse> => {
    const { data } = await http.post<LoginResponse>('/auth/login-admin', payload);
    // Store the access token in memory
    tokenStore.set(data.data.access_token);
    return data;
  },

  getMe: async (): Promise<AdminUser> => {
    const { data } = await http.get<{ data: AdminUser }>('/auth/me');
    return data.data;
  },

  updateProfile: async (payload: AdminProfileFormValues): Promise<AdminUser> => {
    const { data } = await http.patch<{ data: AdminUser }>('/auth/me', payload);
    return data.data;
  },

  updateAvatar: async (file: File): Promise<AdminUser> => {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await http.patch<{ data: AdminUser }>('/auth/me/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data.data;
  },

  logout: async (): Promise<void> => {
    await http.post('/auth/logout');
    tokenStore.clear();
  },

  changePassword: async (payload: AdminChangePasswordFormValues): Promise<void> => {
    await http.patch('/auth/change-password', payload);
  },
};
