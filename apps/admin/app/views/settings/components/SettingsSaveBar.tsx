'use client';

import { useFormActionsBlocked } from '@/app/hooks/use-form-actions-blocked';
import { DiscardButton } from '@/app/components/ui/discard-button';

import { Button } from '@repo/ui/button';
import { cn } from '@repo/ui/lib/utils';
import { Check, Loader2, RotateCcw, Save } from 'lucide-react';
import { Portal } from 'radix-ui';
import { useEffect, useState } from 'react';

interface SettingsSaveBarProps {
  formId: string;
  isDirty: boolean;
  isPending: boolean;
  isLoading: boolean;
  onDiscard: () => void;
  saveLabel: string;
  savedAt?: number;
}

export function SettingsSaveBar({
  formId,
  isDirty,
  isPending,
  isLoading,
  onDiscard,
  saveLabel,
  savedAt = 0,
}: SettingsSaveBarProps) {
  const [dismissedSavedAt, setDismissedSavedAt] = useState(0);
  const showSaved = savedAt > 0 && savedAt !== dismissedSavedAt && !isDirty && !isPending;

  useEffect(() => {
    if (!showSaved) return;
    const timer = window.setTimeout(() => setDismissedSavedAt(savedAt), 1000);
    return () => window.clearTimeout(timer);
  }, [savedAt, showSaved]);

  const blocked = useFormActionsBlocked();
  const disabled = isLoading || isPending;
  const visible = !blocked && (isDirty || isPending || showSaved);

  return (
    <Portal.Root asChild>
      <div
        role="group"
        aria-label="Unsaved settings actions"
        aria-hidden={!visible}
        inert={!visible}
        className={cn(
          'fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 flex items-center justify-end gap-2 rounded-xl border bg-background p-3 transition-[opacity,translate,visibility] duration-200 ease-out motion-reduce:translate-y-0 motion-reduce:transition-none sm:inset-x-auto sm:right-6 sm:bottom-6',
          visible
            ? 'visible translate-y-0 opacity-100'
            : 'invisible pointer-events-none translate-y-1.5 opacity-0',
        )}
      >
        <DiscardButton
          isDirty={isDirty}
          variant="outline"
          className="flex-1 gap-2 transition-[color,background-color,border-color,box-shadow,scale] duration-150 enabled:active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 sm:flex-none"
          disabled={disabled || !isDirty}
          onDiscard={() => {
            setDismissedSavedAt(savedAt);
            onDiscard();
          }}
        >
          <RotateCcw className="h-4 w-4" />
          Discard
        </DiscardButton>
        <Button
          type="submit"
          form={formId}
          className="flex-1 gap-2 transition-[color,background-color,border-color,box-shadow,scale] duration-150 enabled:hover:bg-primary/90 enabled:active:scale-[0.98] disabled:opacity-100 motion-reduce:transition-none motion-reduce:active:scale-100 sm:flex-none"
          disabled={disabled}
          aria-busy={isPending}
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : showSaved ? (
            <Check className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          <span className="grid">
            <span className="invisible col-start-1 row-start-1" aria-hidden="true">
              {saveLabel}
            </span>
            <span className="col-start-1 row-start-1">
              {isPending ? 'Saving...' : showSaved ? 'Saved' : saveLabel}
            </span>
          </span>
        </Button>
        <span role="status" className="sr-only">
          {showSaved ? 'Settings saved' : ''}
        </span>
      </div>
    </Portal.Root>
  );
}
