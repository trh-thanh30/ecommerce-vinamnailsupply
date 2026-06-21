import type { LoginFormValues } from '@/app/schema/login.schema';
import type {
  AdminChangePasswordFormValues,
  AdminProfileFormValues,
} from '@/app/schema/settings.schema';
import { accessTokenAtom } from '@/app/store/auth';
import { ApiError, tokenStore } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAtomValue, useSetAtom } from 'jotai';
import { authApi, type LoginResponse } from '../api/auth.api';

export const useAuth = () => {
  const queryClient = useQueryClient();
  const setAccessToken = useSetAtom(accessTokenAtom);
  const token = useAtomValue(accessTokenAtom);
  const hasAccessToken = !!token || !!tokenStore.get();
  const hasRefreshToken = tokenStore.hasRefreshToken();

  const userQuery = useQuery({
    queryKey: ['user'],
    queryFn: () => authApi.getMe(),
    enabled: hasAccessToken || hasRefreshToken,
    retry: false,
    staleTime: 5 * 60 * 1000,
    refetchOnMount: false,
    refetchOnReconnect: false,
  });

  const authError = userQuery.error instanceof ApiError ? userQuery.error : null;
  const isAuthServiceUnavailable =
    authError !== null && (authError.status === 0 || authError.status >= 500);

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

  const updateProfileMutation = useMutation<
    LoginResponse['data']['user'],
    ApiError,
    AdminProfileFormValues
  >({
    mutationFn: (payload) => authApi.updateProfile(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(['user'], updated);
    },
  });

  const updateAvatarMutation = useMutation<LoginResponse['data']['user'], ApiError, File>({
    mutationFn: (file) => authApi.updateAvatar(file),
    onSuccess: (updated) => {
      queryClient.setQueryData(['user'], updated);
    },
  });

  return {
    user: userQuery.data,
    isLoading: userQuery.isLoading && (hasAccessToken || hasRefreshToken),
    isAuthenticated:
      !isAuthServiceUnavailable &&
      (userQuery.data?.role === 'ADMIN' || userQuery.data?.role === 'STAFF'),
    isAuthServiceUnavailable,
    authError,
    retryAuthCheck: userQuery.refetch,
    login: loginMutation,
    logout: logoutMutation,
    updateProfile: updateProfileMutation,
    updateAvatar: updateAvatarMutation,
    changePassword: changePasswordMutation,
  };
};
