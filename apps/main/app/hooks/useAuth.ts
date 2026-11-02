import { useMutation, useQueryClient } from '@tanstack/react-query';
import { http, tokenStore } from '@repo/shared';
import {
  LoginInput,
  RegisterInput,
  ForgotPasswordInput,
  VerifyInput,
  ResetPasswordInput,
  RequestVerificationInput,
} from '../schema/auth.schema';
import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { useRouter } from 'next/navigation';

type UpdateProfilePayload = {
  full_name?: string;
  username?: string;
  email?: string;
  phone?: string;
  avatar_url?: string | null;
};

type ChangePasswordPayload = {
  currentPassword: string;
  password: string;
  confirmPassword: string;
};

export const useAuth = () => {
  const setUser = useAuthStore((state) => state.setUser);
  const logoutStore = useAuthStore((state) => state.logout);
  const setShowAuthModal = useAuthStore((state) => state.setShowAuthModal);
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
      tokenStore.setRefreshTokenFlag();
      setUser(data.user);
      setShowAuthModal(false);

      // Merge guest cart into user cart
      try {
        const { cartApi } = await import('../api/cart.api');
        await cartApi.mergeCart();
        await queryClient.invalidateQueries({ queryKey: ['cart'] });
      } catch (error) {
        console.error('Failed to merge cart:', error);
      }

      // Merge guest wishlist into user wishlist after login
      try {
        const { wishlistApi } = await import('../api/wishlist.api');
        await wishlistApi.mergeWishlist();
        // Force invalidate after merge
        queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      } catch (error) {
        console.error('Failed to merge wishlist:', error);
      }

      // Conditional redirect: if on cart, go to checkout
      const currentPath = window.location.pathname;
      if (currentPath === '/cart') {
        router.push('/checkout');
      } else if (currentPath !== '/checkout') {
        router.push('/');
      }

      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    },
  });

  // Đăng ký
  const registerMutation = useMutation({
    mutationFn: async (data: RegisterInput) => {
      const response = await http.post('/auth/register', data);
      return response.data.data;
    },
    onSuccess: () => {
      // Chuyển hướng sang trang verify kèm sessionId
      // router.push(`/verify?sessionId=${data.sessionId}`);
      router.push('/login');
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

  // Lấy thông tin profile hiện tại (rehydration)
  const getProfileMutation = useMutation({
    mutationFn: async () => {
      const response = await http.get('/auth/me');
      return response.data.data;
    },
    onSuccess: (data) => {
      setUser(data);
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (payload: UpdateProfilePayload) => {
      const response = await http.patch('/auth/me', payload);
      return response.data.data;
    },
    onSuccess: (data) => {
      setUser(data);
      queryClient.setQueryData(['user-profile'], data);
    },
  });

  const updateAvatarMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);

      const response = await http.patch('/auth/me/avatar', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data.data;
    },
    onSuccess: (data) => {
      setUser(data);
      queryClient.setQueryData(['user-profile'], data);
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (payload: ChangePasswordPayload) => {
      const response = await http.patch('/auth/change-password', payload);
      return response.data;
    },
  });

  // Gửi lại mã xác thực
  const resendVerificationMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await http.post('/auth/resend-verification', {
        sessionId,
      });
      return response.data;
    },
  });

  // Yêu cầu xác thực tài khoản
  const requestVerificationMutation = useMutation({
    mutationFn: async (data: RequestVerificationInput) => {
      const response = await http.post('/auth/request-verification', data);
      return response.data.data;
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
    getProfile: getProfileMutation.mutateAsync,
    updateProfile: updateProfileMutation.mutateAsync,
    updateAvatar: updateAvatarMutation.mutateAsync,
    changePassword: changePasswordMutation.mutateAsync,
    resendVerification: resendVerificationMutation.mutateAsync,
    requestVerification: requestVerificationMutation.mutateAsync,

    // Trạng thái Loading
    isLoading:
      loginMutation.isPending ||
      registerMutation.isPending ||
      verifyMutation.isPending ||
      logoutMutation.isPending ||
      forgotPasswordMutation.isPending ||
      resetPasswordMutation.isPending ||
      getProfileMutation.isPending ||
      updateProfileMutation.isPending ||
      updateAvatarMutation.isPending ||
      changePasswordMutation.isPending ||
      resendVerificationMutation.isPending ||
      requestVerificationMutation.isPending,
    isLoginLoading: loginMutation.isPending,
    isRegisterLoading: registerMutation.isPending,
    isVerifyLoading:
      verifyMutation.isPending ||
      resendVerificationMutation.isPending ||
      requestVerificationMutation.isPending,
    isResending: resendVerificationMutation.isPending,
    isForgotPasswordLoading: forgotPasswordMutation.isPending,
    isResetPasswordLoading: resetPasswordMutation.isPending,
    isProfileLoading: getProfileMutation.isPending,
    isUpdatingProfile: updateProfileMutation.isPending || updateAvatarMutation.isPending,
    isChangingPassword: changePasswordMutation.isPending,
    isRequestingVerification: requestVerificationMutation.isPending,
  };
};
