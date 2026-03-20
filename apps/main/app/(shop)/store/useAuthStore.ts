import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Cấu trúc User thực tế từ NestJS/Prisma của bạn
export interface User {
  id: string;
  email: string;
  username: string;
  full_name?: string;
  avatar_url?: string;
  role: 'USER' | 'ADMIN' | 'STAFF';
  status?: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      logout: () => set({ user: null, isAuthenticated: false }),
    }),
    {
      name: 'auth-storage', // Lưu trạng thái đăng nhập vào localStorage
    },
  ),
);
