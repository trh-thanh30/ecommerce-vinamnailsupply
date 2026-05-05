import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const AUTH_STORAGE_KEY = 'auth-storage';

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
  loyalty_points_balance?: number;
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
      logout: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem(AUTH_STORAGE_KEY);
        }

        set({ user: null, isAuthenticated: false, showAuthModal: false });
      },
      setShowAuthModal: (show) => set({ showAuthModal: show }),
    }),
    {
      name: AUTH_STORAGE_KEY,
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
