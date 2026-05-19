'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useToast } from '@repo/shared';

import { hasAdvancedFilters, type AdvancedFiltersState } from '@/lib/constants/filters';

interface UseFilterApplicationOptions {
  isFetching: boolean;
  isError?: boolean;
  error?: unknown;
  onApply: (filters: AdvancedFiltersState) => void;
  onBeforeApply?: () => void;
  onSuccess?: () => void;
}

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Failed to apply filters';

export const useFilterApplication = ({
  isFetching,
  isError = false,
  error,
  onApply,
  onBeforeApply,
  onSuccess,
}: UseFilterApplicationOptions) => {
  const toast = useToast();
  const toastIdRef = useRef<string | number | null>(null);
  const actionRef = useRef<'apply' | 'clear'>('apply');
  const [isApplyingFilters, setIsApplyingFilters] = useState(false);

  const applyFilters = useCallback(
    (filters: AdvancedFiltersState) => {
      const action = hasAdvancedFilters(filters) ? 'apply' : 'clear';

      actionRef.current = action;
      toastIdRef.current = toast.loading(
        action === 'clear' ? 'Clearing filters...' : 'Applying filters...',
      );

      setIsApplyingFilters(true);
      onBeforeApply?.();
      onApply(filters);
    },
    [onApply, onBeforeApply, toast],
  );

  useEffect(() => {
    if (!isApplyingFilters || isFetching) return;

    const toastId = toastIdRef.current ?? undefined;

    if (isError) {
      toast.error(getErrorMessage(error), toastId ? { id: toastId } : undefined);
      setIsApplyingFilters(false);
      toastIdRef.current = null;
      return;
    }

    onSuccess?.();
    toast.success(
      actionRef.current === 'clear'
        ? 'Filters cleared successfully'
        : 'Filters applied successfully',
      toastId ? { id: toastId } : undefined,
    );
    setIsApplyingFilters(false);
    toastIdRef.current = null;
  }, [error, isApplyingFilters, isError, isFetching, onSuccess, toast]);

  return {
    applyFilters,
    isApplyingFilters,
  };
};
