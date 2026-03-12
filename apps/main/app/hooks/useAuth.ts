import { useMutation, useQueryClient } from '@tanstack/react-query';
import { http, tokenStore } from '@repo/shared';
import { LoginInput, RegisterInput, ForgotPasswordInput } from '../schema/auth.schema';
import { useAuthStore } from '../store/useAuthStore';
import { useRouter } from 'next/navigation';

export const useAuth = () => {
  const setUser = useAuthStore((state) => state.setUser);
  const logoutStore = useAuthStore((state) => state.logout);
  const router = useRouter();
  const queryClient = useQueryClient();

  // Đăng nhập
  const loginMutation = useMutation({
    mutationFn: async (data: LoginInput) => {
      const response = await http.post('/auth/login', data);
      return response.data.data;
    },
    onSuccess: (data) => {
      tokenStore.set(data.access_token);
      setUser(data.user);
      router.push('/');
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    },
  });

  // Đăng ký
  const registerMutation = useMutation({
    mutationFn: async (data: RegisterInput) => {
      await http.post('/auth/register', data);
      return true;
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
      await http.post('/auth/forgot-password', data);
      return true;
    },
  });

  return {
    // Dùng mutateAsync để có thể await và kiểm tra truthiness (nếu cần)
    login: loginMutation.mutateAsync,
    register: registerMutation.mutateAsync,
    logout: logoutMutation.mutateAsync,
    forgotPassword: forgotPasswordMutation.mutateAsync,

    // Trạng thái Loading
    isLoading:
      loginMutation.isPending ||
      registerMutation.isPending ||
      logoutMutation.isPending ||
      forgotPasswordMutation.isPending,
    isLoginLoading: loginMutation.isPending,
    isRegisterLoading: registerMutation.isPending,
  };
};
