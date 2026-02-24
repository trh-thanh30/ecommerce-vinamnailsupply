import type { LoginFormValues } from '@/app/schema/login.schema';
import { ApiError } from '@repo/shared';
import { useMutation } from '@tanstack/react-query';
import { authApi, type LoginResponse } from '../api/auth.api';

export const useAuth = () => {
  const loginMutation = useMutation<LoginResponse, ApiError, LoginFormValues>({
    mutationFn: (payload) => authApi.login(payload),
  });

  const logoutMutation = useMutation<void, ApiError>({
    mutationFn: () => authApi.logout(),
  });

  return {
    login: loginMutation,
    logout: logoutMutation,
  };
};
