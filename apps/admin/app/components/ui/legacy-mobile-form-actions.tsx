'use client';

import { Button } from '@repo/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { ChevronLeft, Loader2, MoreHorizontal, RotateCcw, Save } from 'lucide-react';
import { useState } from 'react';

// Retained ellipsis variant. Pages currently render MobileFormActions instead.
export function LegacyMobileFormActions({
  onBack,
  onDiscard,
  onSave,
  isDirty,
  isSubmitting,
  saveLabel,
}: {
  onBack: () => void;
  onDiscard: () => void;
  onSave: () => void;
  isDirty: boolean;
  isSubmitting: boolean;
  saveLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const run = (action: () => void) => {
    setOpen(false);
    action();
  };
  return (
    <div className="fixed bottom-4 right-4 z-20 sm:hidden">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            size="icon-lg"
            className="h-12 w-12 rounded-full border border-border/60 shadow-lg"
            aria-label="Open quick actions"
          >
            <MoreHorizontal className="h-5 w-5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" side="top" className="w-56 p-2">
          <div className="space-y-1">
            <Button
              type="button"
              variant="ghost"
              className="w-full justify-start"
              disabled={isSubmitting}
              onClick={() => run(onBack)}
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="w-full justify-start"
              disabled={!isDirty || isSubmitting}
              onClick={() => run(onDiscard)}
            >
              <RotateCcw className="h-4 w-4" />
              Discard
            </Button>
            <Button
              type="button"
              className="w-full justify-start"
              disabled={isSubmitting}
              onClick={() => run(onSave)}
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saveLabel}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
