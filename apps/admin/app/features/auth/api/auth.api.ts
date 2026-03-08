import type { LoginFormValues } from '@/app/schema/login.schema';
import { http, tokenStore } from '@repo/shared';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LoginResponse {
  data: {
    access_token: string;
    user: {
      id: string;
      email: string;
      username: string;
      role: string;
    };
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

  logout: async (): Promise<void> => {
    await http.post('/auth/logout');
    tokenStore.clear();
  },
};
