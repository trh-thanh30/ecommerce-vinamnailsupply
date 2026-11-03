'use client';

import { useFormActionsBlocked } from '@/app/hooks/use-form-actions-blocked';
import { Button } from '@repo/ui/button';
import { cn } from '@repo/ui/lib/utils';
import { ArrowLeft, Loader2, RotateCcw, Save } from 'lucide-react';
import { Portal } from 'radix-ui';
import { useEffect, useState, type RefObject } from 'react';

interface MobileFormActionsProps {
  actionsRef: RefObject<HTMLDivElement | null>;
  isDirty: boolean;
  isSubmitting: boolean;
  isBlocked?: boolean;
  canSave?: boolean;
  backLabel?: string;
  label?: string;
  saveLabel: string;
  onSave: () => void;
  onDiscard: () => void;
  onBack: () => void;
}

export function MobileFormActions({
  actionsRef,
  isDirty,
  isSubmitting,
  isBlocked = false,
  canSave = true,
  backLabel = 'Back',
  label = 'Form actions',
  saveLabel,
  onSave,
  onDiscard,
  onBack,
}: MobileFormActionsProps) {
  const overlayOpen = useFormActionsBlocked();
  const [headerVisible, setHeaderVisible] = useState(true);

  useEffect(() => {
    const actions = actionsRef.current;
    if (!actions || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) setHeaderVisible(entry.isIntersecting);
      },
      {
        root: actions.closest('main'),
        threshold: 0,
      },
    );
    observer.observe(actions);
    return () => observer.disconnect();
  });

  const visible = !headerVisible && !overlayOpen && !isBlocked;
  const disabled = !visible || !isDirty || isSubmitting;

  return (
    <Portal.Root asChild>
      <div
        role="group"
        aria-label={label}
        aria-hidden={!visible}
        inert={!visible}
        className={cn(
          'fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 flex items-center gap-2 rounded-xl border bg-background p-3 transition-[opacity,translate,visibility] duration-200 ease-out motion-reduce:translate-y-0 motion-reduce:transition-none sm:hidden',
          visible
            ? 'visible translate-y-0 opacity-100'
            : 'invisible pointer-events-none translate-y-1.5 opacity-0',
        )}
      >
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-11 w-11 shrink-0 rounded-full shadow-none"
          aria-label={backLabel}
          title={backLabel}
          disabled={!visible || isSubmitting}
          onClick={onBack}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11 min-w-0 flex-1 gap-2 px-3"
          disabled={disabled}
          onClick={onDiscard}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Discard
        </Button>
        <Button
          type="button"
          className="h-11 min-w-0 flex-1 gap-2 px-3"
          disabled={!visible || !canSave || isSubmitting}
          onClick={onSave}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {isSubmitting ? 'Saving...' : saveLabel}
        </Button>
      </div>
    </Portal.Root>
  );
}
