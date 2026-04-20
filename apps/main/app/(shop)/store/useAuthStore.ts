import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Cấu trúc User thực tế từ NestJS/Prisma của bạn
export interface User {
  id: string;
  email: string;
  username: string;
  full_name?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
  role: 'USER' | 'ADMIN' | 'STAFF';
  customer_tier: 'MEMBER' | 'WHOLESALE';
  status?: string;
  is_verified?: boolean;
  created_at?: string;
  updated_at?: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  showAuthModal: boolean;
  setUser: (user: User | null) => void;
  logout: () => void;
  setShowAuthModal: (show: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      showAuthModal: false,
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      logout: () => set({ user: null, isAuthenticated: false }),
      setShowAuthModal: (show) => set({ showAuthModal: show }),
    }),
    {
      name: 'auth-storage', // Lưu trạng thái đăng nhập vào localStorage
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }), // Only persist user and isAuthenticated, not the modal state
    },
  ),
);
