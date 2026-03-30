import type { LoginFormValues } from '@/app/schema/login.schema';
import { accessTokenAtom } from '@/app/store/auth';
import { ApiError, tokenStore } from '@repo/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSetAtom } from 'jotai';
import { authApi, type LoginResponse } from '../api/auth.api';

export const useAuth = () => {
  const queryClient = useQueryClient();
  const setAccessToken = useSetAtom(accessTokenAtom);

  const loginMutation = useMutation<LoginResponse, ApiError, LoginFormValues>({
    mutationFn: (payload) => authApi.login(payload),
    onSuccess: (data) => {
      const token = data.data.access_token;
      setAccessToken(token);
      tokenStore.set(token);
      tokenStore.setRefreshTokenFlag();
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });

  const logoutMutation = useMutation<void, ApiError>({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      setAccessToken(null);
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });

  return {
    login: loginMutation,
    logout: logoutMutation,
  };
};
