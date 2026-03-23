import { useMutation, useQueryClient } from '@tanstack/react-query';
import { http, tokenStore } from '@repo/shared';
import {
  LoginInput,
  RegisterInput,
  ForgotPasswordInput,
  VerifyInput,
  ResetPasswordInput,
} from '../schema/auth.schema';
import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { useRouter } from 'next/navigation';

export const useAuth = () => {
  const setUser = useAuthStore((state) => state.setUser);
  const logoutStore = useAuthStore((state) => state.logout);
  const router = useRouter();
  const queryClient = useQueryClient();

  // Đăng nhập
  const loginMutation = useMutation({
    mutationFn: async (data: LoginInput) => {
      const response = await http.post('/auth/login', {
        usernameOrEmail: data.email,
        password: data.password,
      });
      return response.data.data;
    },
    onSuccess: async (data) => {
      tokenStore.set(data.access_token);
      setUser(data.user);

      // Merge guest wishlist into user wishlist after login
      try {
        const { wishlistApi } = await import('../api/wishlist.api');
        await wishlistApi.mergeWishlist();
        // Force sync after merge
        const { useWishlist } = await import('./useWishlist');
        useWishlist.getState().syncWishlist();
      } catch (error) {
        console.error('Failed to merge/sync wishlist:', error);
      }

      router.push('/');
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    },
  });

  // Đăng ký
  const registerMutation = useMutation({
    mutationFn: async (data: RegisterInput) => {
      const response = await http.post('/auth/register', data);
      return response.data.data;
    },
    onSuccess: (data) => {
      // Chuyển hướng sang trang verify kèm sessionId
      router.push(`/verify?sessionId=${data.sessionId}`);
    },
  });

  // Xác thực tài khoản
  const verifyMutation = useMutation({
    mutationFn: async (data: VerifyInput & { sessionId: string }) => {
      const response = await http.post('/auth/verify', data);
      return response.data.data;
    },
    onSuccess: () => {
      router.push('/login');
    },
  });

  // Đăng xuất
  const logoutMutation = useMutation({
    mutationFn: () => http.post('/auth/logout'),
    onSettled: () => {
      tokenStore.clear();
      logoutStore();
      queryClient.clear();
      router.push('/login');
    },
  });

  // Quên mật khẩu
  const forgotPasswordMutation = useMutation({
    mutationFn: async (data: ForgotPasswordInput) => {
      const response = await http.post('/auth/forgot-password', data);
      return response.data.data;
    },
    // Không redirect ở đây nữa để View tự xử lý
  });

  // Đặt lại mật khẩu
  const resetPasswordMutation = useMutation({
    mutationFn: async (data: ResetPasswordInput & { sessionId: string }) => {
      const response = await http.post('/auth/reset-password', data);
      return response.data.data;
    },
    onSuccess: () => {
      router.push('/login');
    },
  });

  return {
    // Dùng mutateAsync để có thể await và kiểm tra truthiness (nếu cần)
    login: loginMutation.mutateAsync,
    register: registerMutation.mutateAsync,
    verify: verifyMutation.mutateAsync,
    logout: logoutMutation.mutateAsync,
    forgotPassword: forgotPasswordMutation.mutateAsync,
    resetPassword: resetPasswordMutation.mutateAsync,

    // Trạng thái Loading
    isLoading:
      loginMutation.isPending ||
      registerMutation.isPending ||
      verifyMutation.isPending ||
      logoutMutation.isPending ||
      forgotPasswordMutation.isPending ||
      resetPasswordMutation.isPending,
    isLoginLoading: loginMutation.isPending,
    isRegisterLoading: registerMutation.isPending,
    isVerifyLoading: verifyMutation.isPending,
    isForgotPasswordLoading: forgotPasswordMutation.isPending,
    isResetPasswordLoading: resetPasswordMutation.isPending,
  };
};
