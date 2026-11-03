'use client';

import { useToast } from '@repo/shared';

// Create always reaches validation. Edit skips unchanged writes.
// Header, keyboard and mobile submits use the same guard.
export function useFormSave<Args extends unknown[], Result>(
  isDirty: boolean,
  isSubmitting: boolean,
  submit: (...args: Args) => Result,
  mode: 'create' | 'edit' = 'edit',
) {
  const toast = useToast();
  return (...args: Args): Result | undefined => {
    if (isSubmitting || (mode === 'edit' && !isDirty)) {
      const event = args[0] as { preventDefault?: () => void } | undefined;
      event?.preventDefault?.();
      if (!isSubmitting) toast.info('No changes to save');
      return;
    }
    return submit(...args);
  };
}
