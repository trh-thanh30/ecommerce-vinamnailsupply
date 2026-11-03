'use client';

import { UnsavedChangesContext } from '@/app/components/layout/unsaved-changes-provider';
import { useContext, useEffect, useId } from 'react';

interface UnsavedChangesGuardOptions {
  isDirty: boolean;
  isSubmitting?: boolean;
  backHref?: string;
}

export function useUnsavedChangesGuard({
  isDirty,
  isSubmitting = false,
  backHref,
}: UnsavedChangesGuardOptions) {
  const context = useContext(UnsavedChangesContext);
  if (!context) throw new Error('useUnsavedChangesGuard requires UnsavedChangesProvider');
  const id = useId();
  const { register, navigateTo } = context;
  useEffect(() => register(id, { isDirty, isSubmitting }), [id, register, isDirty, isSubmitting]);
  return {
    requestBack: () => {
      if (backHref) navigateTo(backHref);
    },
    requestNavigation: navigateTo,
  };
}
