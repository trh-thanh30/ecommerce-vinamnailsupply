'use client';

import { Button } from '@repo/ui/button';
import { RotateCcw, Save } from 'lucide-react';

interface SettingsSaveBarProps {
  formId: string;
  isDirty: boolean;
  isPending: boolean;
  isLoading: boolean;
  onDiscard: () => void;
  saveLabel: string;
}

export function SettingsSaveBar({
  formId,
  isDirty,
  isPending,
  isLoading,
  onDiscard,
  saveLabel,
}: SettingsSaveBarProps) {
  const disabled = isLoading || isPending;

  return (
    <div className="sticky top-3 z-30 flex flex-col gap-3 rounded-xl border border-border/80 bg-background/95 px-4 py-3 shadow-sm backdrop-blur sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-medium">{isDirty ? 'Unsaved changes' : 'All changes saved'}</p>
        <p className="text-xs text-muted-foreground">
          {isDirty
            ? 'Review the preview, then save or discard your edits.'
            : 'You are viewing the saved configuration.'}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          className="gap-2"
          disabled={disabled || !isDirty}
          onClick={onDiscard}
        >
          <RotateCcw className="h-4 w-4" />
          Discard
        </Button>
        <Button type="submit" form={formId} className="gap-2" disabled={disabled || !isDirty}>
          <Save className="h-4 w-4" />
          {isPending ? 'Saving...' : saveLabel}
        </Button>
      </div>
    </div>
  );
}
