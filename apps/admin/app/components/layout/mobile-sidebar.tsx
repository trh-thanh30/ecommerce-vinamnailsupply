'use client';

import { Button } from '@repo/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@repo/ui/sheet';
import { useAtom } from 'jotai';
import { Menu } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { isSidebarMobileOpenAtom } from '../../store/sidebar';
import { Sidebar } from './sidebar';

export function MobileSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useAtom(isSidebarMobileOpenAtom);

  useEffect(() => {
    setOpen(false);
  }, [pathname, setOpen]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    closeOnDesktop();
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [setOpen]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu aria-hidden="true" className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent aria-describedby={undefined}>
        <SheetTitle className="sr-only">Main navigation</SheetTitle>
        <Sidebar mobile />
      </SheetContent>
    </Sheet>
  );
}
