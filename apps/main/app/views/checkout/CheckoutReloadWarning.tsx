'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@repo/ui/alert-dialog';
import { Button } from '@repo/ui/button';
import { TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface CheckoutReloadWarningProps {
  enabled: boolean;
}

export default function CheckoutReloadWarning({ enabled }: CheckoutReloadWarningProps) {
  const [open, setOpen] = useState(false);
  const allowUnloadRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (allowUnloadRef.current) return;

      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;

    const handleReloadShortcut = (event: KeyboardEvent) => {
      const key = typeof event.key === 'string' ? event.key : '';
      const isReloadShortcut =
        key === 'F5' || (key.toLowerCase() === 'r' && (event.ctrlKey || event.metaKey));

      if (!isReloadShortcut || event.altKey) return;

      event.preventDefault();
      setOpen(true);
    };

    window.addEventListener('keydown', handleReloadShortcut);

    return () => window.removeEventListener('keydown', handleReloadShortcut);
  }, [enabled]);

  const handleConfirmReload = () => {
    allowUnloadRef.current = true;
    setOpen(false);
    window.location.reload();
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogContent className="border-zinc-100 sm:rounded-none">
        <AlertDialogHeader className="space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-400 sm:mx-0">
            <TriangleAlert size={24} strokeWidth={2.5} />
          </div>
          <AlertDialogTitle className="text-xl font-semibold text-zinc-900">
            Reload checkout page?
          </AlertDialogTitle>
          <AlertDialogDescription className="leading-relaxed text-zinc-500">
            The checkout details you have entered may be lost if you reload this page.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button
              variant="outline"
              className="cursor-pointer rounded-none focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-zinc-200"
            >
              Keep editing
            </Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button
              className="cursor-pointer rounded-none bg-primary-400 text-white hover:bg-primary-500"
              onClick={handleConfirmReload}
            >
              Reload page
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
