'use client';

import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { useState, type ComponentProps } from 'react';

type DiscardButtonProps = Omit<ComponentProps<typeof Button>, 'onClick' | 'type'> & {
  isDirty: boolean;
  onDiscard: () => void;
};

export function useDiscardConfirmation(isDirty: boolean, onDiscard: () => void) {
  const [open, setOpen] = useState(false);

  return {
    canDiscard: isDirty,
    requestDiscard: () => {
      if (isDirty) setOpen(true);
    },
    confirmationDialog: (
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Discard changes?"
        description="Your unsaved changes will be lost. This cannot be undone."
        confirmText="Discard changes"
        cancelText="Keep editing"
        onConfirm={onDiscard}
      />
    ),
  };
}

export function DiscardButton({
  isDirty,
  onDiscard,
  children = 'Discard',
  variant = 'outline',
  disabled = false,
  ...props
}: DiscardButtonProps) {
  const { requestDiscard, confirmationDialog } = useDiscardConfirmation(isDirty, onDiscard);

  return (
    <>
      <Button
        {...props}
        type="button"
        variant={variant}
        onClick={requestDiscard}
        disabled={disabled || !isDirty}
      >
        {children}
      </Button>
      {confirmationDialog}
    </>
  );
}
