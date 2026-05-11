import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addressApi, type AddressListParams } from '../api/address.api';
import { AddressFormData } from '../schema/address.schema';

interface UseAddressOptions {
  enabled?: boolean;
}

export const useAddress = (params: AddressListParams = {}, options: UseAddressOptions = {}) => {
  const queryClient = useQueryClient();
  const isQueryEnabled = options.enabled ?? true;

  // Fetch all addresses for the current user
  const {
    data: addressResponse,
    isFetching,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['addresses', params],
    enabled: isQueryEnabled,
    placeholderData: (previousData) => previousData,
    queryFn: async () => {
      const response = await addressApi.getAddresses(params);
      const data = response.data || [];
      return {
        data: data.sort((a, b) => {
          if (a.is_default && !b.is_default) return -1;
          if (!a.is_default && b.is_default) return 1;
          return 0;
        }),
        pagination: response.pagination,
      };
    },
  });

  const addresses = addressResponse?.data || [];

  const sortedAddresses = [...addresses].sort((a, b) => {
    if (a.is_default && !b.is_default) return -1;
    if (!a.is_default && b.is_default) return 1;
    return 0;
  });

  // Create address mutation
  const createMutation = useMutation({
    mutationFn: async (data: AddressFormData) => {
      const response = await addressApi.createAddress(data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
    },
  });

  // Update address mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<AddressFormData> }) => {
      const response = await addressApi.updateAddress(id, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
    },
  });

  // Delete address mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await addressApi.deleteAddress(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
    },
  });

  // Set as default address mutation
  const setDefaultMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await addressApi.updateAddress(id, { is_default: true });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
    },
  });

  const getAddressById = (id: string) => {
    return sortedAddresses.find((addr) => addr.id === id);
  };

  const getDefaultAddress = () => {
    return sortedAddresses.find((addr) => addr.is_default);
  };

  return {
    addresses: sortedAddresses,
    pagination: addressResponse?.pagination,
    isInitialLoading: isLoading && !addressResponse,
    isFetching,
    isMutating:
      createMutation.isPending ||
      updateMutation.isPending ||
      deleteMutation.isPending ||
      setDefaultMutation.isPending,
    isLoading: isLoading || isFetching,
    error: (error as Error)?.message || null,
    createAddress: createMutation.mutateAsync,
    updateAddress: updateMutation.mutateAsync,
    deleteAddress: deleteMutation.mutateAsync,
    setDefaultAddress: setDefaultMutation.mutateAsync,
    getAddressById,
    getDefaultAddress,
  };
};
