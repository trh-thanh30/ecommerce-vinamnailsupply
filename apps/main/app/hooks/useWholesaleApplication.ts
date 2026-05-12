import { useMutation } from '@tanstack/react-query';
import {
  wholesaleApplicationApi,
  type CreateWholesaleApplicationPayload,
} from '../api/wholesale-application.api';

export const useCreateWholesaleApplication = () =>
  useMutation({
    mutationFn: (payload: CreateWholesaleApplicationPayload) =>
      wholesaleApplicationApi.create(payload),
  });
