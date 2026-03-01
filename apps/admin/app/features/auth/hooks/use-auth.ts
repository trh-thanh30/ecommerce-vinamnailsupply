import type { LoginFormValues } from '@/app/schema/login.schema';
import { ApiError } from '@repo/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi, type LoginResponse } from '../api/auth.api';

export const useAuth = () => {
  const queryClient = useQueryClient();
  const loginMutation = useMutation<LoginResponse, ApiError, LoginFormValues>({
    mutationFn: (payload) => authApi.login(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });

  const logoutMutation = useMutation<void, ApiError>({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });

  return {
    login: loginMutation,
    logout: logoutMutation,
  };
};
