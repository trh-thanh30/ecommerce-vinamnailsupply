'use client';

import { isSidebarMobileOpenAtom } from '@/app/store/sidebar';
import { useAtomValue } from 'jotai';
import { useEffect, useState } from 'react';

export function useFormActionsBlocked() {
  const sidebarOpen = useAtomValue(isSidebarMobileOpenAtom);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    const update = () =>
      setDialogOpen(
        Boolean(
          document.querySelector(
            '[role="dialog"]:not([data-state="closed"]):not([aria-hidden="true"]), [role="alertdialog"]:not([data-state="closed"]):not([aria-hidden="true"])',
          ),
        ),
      );
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-state', 'aria-hidden', 'role'],
    });
    return () => observer.disconnect();
  }, []);

  return sidebarOpen || dialogOpen;
}
