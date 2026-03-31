import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { addressApi, Address } from '../api/address.api';
import { AddressFormData } from '../schema/address.schema';

export const useAddress = () => {
  const queryClient = useQueryClient();

  // Fetch all addresses for the current user
  const {
    data: addresses = [],
    isLoading,
    error,
  } = useQuery<Address[]>({
    queryKey: ['addresses'],
    queryFn: async () => {
      const response = await addressApi.getAddresses();
      const data = response.data || [];
      return data.sort((a, b) => {
        if (a.is_default && !b.is_default) return -1;
        if (!a.is_default && b.is_default) return 1;
        return 0;
      });
    },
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
    return (addresses as Address[]).find((addr) => addr.id === id);
  };

  const getDefaultAddress = () => {
    return (addresses as Address[]).find((addr) => addr.is_default);
  };

  return {
    addresses: addresses as Address[],
    isLoading:
      isLoading ||
      createMutation.isPending ||
      updateMutation.isPending ||
      deleteMutation.isPending ||
      setDefaultMutation.isPending,
    error: (error as Error)?.message || null,
    createAddress: createMutation.mutateAsync,
    updateAddress: updateMutation.mutateAsync,
    deleteAddress: deleteMutation.mutateAsync,
    setDefaultAddress: setDefaultMutation.mutateAsync,
    getAddressById,
    getDefaultAddress,
  };
};
