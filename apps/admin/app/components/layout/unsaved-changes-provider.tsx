'use client';

import { UnsavedNavigationService } from '@/app/services/unsaved-navigation.service';
import { isSidebarMobileOpenAtom } from '@/app/store/sidebar';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { useSetAtom } from 'jotai';
import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

interface GuardState {
  isDirty: boolean;
  isSubmitting: boolean;
}

interface GuardContext {
  register: (id: string, state: GuardState) => () => void;
  navigateTo: (href: string) => void;
}

export const UnsavedChangesContext = createContext<GuardContext | null>(null);

export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const closeSidebar = useSetAtom(isSidebarMobileOpenAtom);
  const guards = useRef(new Map<string, GuardState>());
  const service = useRef<UnsavedNavigationService | null>(null);
  const pendingAction = useRef<(() => void) | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const register = useCallback((id: string, state: GuardState) => {
    guards.current.set(id, state);
    service.current?.refresh();
    setBusy([...guards.current.values()].some((guard) => guard.isSubmitting));
    return () => {
      guards.current.delete(id);
      service.current?.refresh();
      setBusy([...guards.current.values()].some((guard) => guard.isSubmitting));
    };
  }, []);

  useEffect(() => {
    const controller = new UnsavedNavigationService({
      window,
      document,
      isDirty: () => [...guards.current.values()].some((guard) => guard.isDirty),
      isBusy: () => [...guards.current.values()].some((guard) => guard.isSubmitting),
      navigate: (href) => router.push(href),
      onLeave: () => closeSidebar(false),
      onBlocked: (action) => {
        if (pendingAction.current) return;
        pendingAction.current = action;
        setOpen(true);
      },
    });
    service.current = controller;
    controller.start();
    return () => {
      controller.stop();
      service.current = null;
    };
  }, [router, closeSidebar]);

  const navigateTo = useCallback((href: string) => service.current?.navigateTo(href), []);
  const context = useMemo(() => ({ register, navigateTo }), [register, navigateTo]);

  return (
    <UnsavedChangesContext.Provider value={context}>
      {children}
      <ConfirmDialog
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          if (!value) pendingAction.current = null;
        }}
        title="Leave without saving?"
        description="Your unsaved changes will be lost."
        confirmText="Leave page"
        cancelText="Keep editing"
        isConfirming={busy}
        onConfirm={() => {
          if ([...guards.current.values()].some((guard) => guard.isSubmitting)) return;
          const action = pendingAction.current;
          pendingAction.current = null;
          setOpen(false);
          action?.();
        }}
      />
    </UnsavedChangesContext.Provider>
  );
}
