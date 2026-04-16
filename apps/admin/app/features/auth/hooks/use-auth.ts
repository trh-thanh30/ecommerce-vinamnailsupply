import type { LoginFormValues } from '@/app/schema/login.schema';
import type { AdminChangePasswordFormValues } from '@/app/schema/settings.schema';
import { accessTokenAtom } from '@/app/store/auth';
import { ApiError, tokenStore } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAtomValue, useSetAtom } from 'jotai';
import { authApi, type LoginResponse } from '../api/auth.api';

export const useAuth = () => {
  const queryClient = useQueryClient();
  const setAccessToken = useSetAtom(accessTokenAtom);
  const token = useAtomValue(accessTokenAtom);

  const userQuery = useQuery({
    queryKey: ['user'],
    queryFn: () => authApi.getMe(),
    enabled: !!token || tokenStore.hasRefreshToken(),
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const loginMutation = useMutation<LoginResponse, ApiError, LoginFormValues>({
    mutationFn: (payload) => authApi.login(payload),
    onSuccess: (data) => {
      const token = data.data.access_token;
      setAccessToken(token);
      tokenStore.set(token);
      tokenStore.setRefreshTokenFlag();
      queryClient.setQueryData(['user'], data.data.user);
    },
  });

  const logoutMutation = useMutation<void, ApiError>({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      setAccessToken(null);
      queryClient.setQueryData(['user'], null);
      queryClient.removeQueries({ queryKey: ['user'] });
    },
  });

  const changePasswordMutation = useMutation<void, ApiError, AdminChangePasswordFormValues>({
    mutationFn: (payload) => authApi.changePassword(payload),
  });

  return {
    user: userQuery.data,
    isLoading: userQuery.isLoading && (!!token || tokenStore.hasRefreshToken()),
    isAuthenticated: !!userQuery.data,
    login: loginMutation,
    logout: logoutMutation,
    changePassword: changePasswordMutation,
  };
};
