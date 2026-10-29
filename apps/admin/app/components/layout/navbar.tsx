'use client';

import NavHeader from '@/app/components/ui/nav-header';
import { useCatalogSearch } from '@/app/features/catalog/hooks/use-catalog-search';
import { Button } from '@repo/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { useAtom } from 'jotai';
import { Loader2, Menu, Search, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { isSidebarMobileOpenAtom } from '../../store/sidebar';

const routeTitleMap: Record<string, string> = {
  '/': 'Overview',
  '/products': 'Products',
  '/inventory': 'Inventory',
  '/categories': 'Categories',
  '/brands': 'Brands',
  '/media': 'Media',
  '/orders': 'Orders',
  '/invoice': 'Invoice',
  '/notifications': 'Notifications',
  '/coupons': 'Coupons',
  '/shipping': 'Shipping',
  '/shipping-fees': 'Shipping',
  '/customers': 'Customers',
  '/settings': 'Settings',
};

function getPageTitle(pathname: string) {
  const matchedEntry = Object.entries(routeTitleMap)
    .sort((a, b) => b[0].length - a[0].length)
    .find(([route]) =>
      route === '/' ? pathname === '/' : pathname === route || pathname.startsWith(`${route}/`),
    );

  return matchedEntry?.[1] ?? 'Dashboard';
}

export function Navbar() {
  const pathname = usePathname();
  const [isSidebarMobileOpen, setIsSidebarMobileOpen] = useAtom(isSidebarMobileOpenAtom);
  const [searchValue, setSearchValue] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [debouncedSearchValue, setDebouncedSearchValue] = useState('');
  const normalizedSearchValue = searchValue.trim();
  const effectiveQuery = debouncedSearchValue.length >= 1 ? debouncedSearchValue : '';
  const { data: searchResults, isFetching: isSearching } = useCatalogSearch(effectiveQuery);

  useEffect(() => {
    setIsSearchOpen(false);
    setSearchValue('');
  }, [pathname]);

  useEffect(() => {
    if (normalizedSearchValue.length >= 1) {
      setIsSearchOpen(true);
    }
  }, [normalizedSearchValue]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearchValue(normalizedSearchValue);
    }, 250);

    return () => clearTimeout(timeout);
  }, [normalizedSearchValue]);

  const pageTitle = getPageTitle(pathname);

  return (
    <header className="sticky top-0 z-20 flex h-16 w-full shrink-0 items-center justify-between border-b bg-background px-4 transform-[translateZ(0)] backdrop-blur transition-all md:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3 md:gap-4">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 lg:hidden"
          onClick={() => setIsSidebarMobileOpen(!isSidebarMobileOpen)}
          aria-label={isSidebarMobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {isSidebarMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>

        <div className="min-w-0 md:hidden">
          <p className="truncate text-sm font-semibold text-foreground">{pageTitle}</p>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Admin panel
          </p>
        </div>

        <div className="relative hidden w-full max-w-md md:block">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            onFocus={() => setIsSearchOpen(true)}
            placeholder="Search products, orders, customers..."
            className="bg-surface-subtle border-none pl-8 pr-9 focus-visible:ring-1"
          />
          {isSearching ? (
            <Loader2 className="absolute right-2.5 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
          ) : null}
        </div>

        <Dialog open={isSearchOpen} onOpenChange={setIsSearchOpen}>
          <DialogContent
            className="top-[18vh] max-h-[72vh] w-[calc(100vw-2rem)] max-w-2xl translate-y-0 gap-0 overflow-hidden rounded-xl p-0 shadow-2xl"
            onCloseAutoFocus={(event) => event.preventDefault()}
          >
            <DialogTitle className="sr-only">Search the admin portal</DialogTitle>

            <div className="relative border-b">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder="Search products, orders, customers..."
                aria-label="Search the admin portal"
                className="h-14 rounded-none border-0 bg-transparent pl-11 pr-20 text-base shadow-none focus-visible:ring-0"
              />
              {isSearching ? (
                <Loader2 className="absolute right-12 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
              ) : null}
            </div>

            <div className="max-h-[calc(72vh-3.5rem)] overflow-y-auto p-2">
              <div className="space-y-2">
                {effectiveQuery.length === 0 && (
                  <div className="rounded-lg px-3 py-4 text-sm text-muted-foreground">
                    Start typing to search products, orders, customers, and more.
                  </div>
                )}

                {isSearching && (
                  <div className="flex items-center gap-2 rounded-lg px-3 py-4 text-sm text-muted-foreground">
                    <Search className="h-4 w-4 animate-pulse" />
                    Searching...
                  </div>
                )}

                {!isSearching &&
                  effectiveQuery.length > 0 &&
                  searchResults?.sections.length === 0 && (
                    <div className="rounded-lg px-3 py-4 text-sm text-muted-foreground">
                      No results found for{' '}
                      <span className="font-medium">&quot;{effectiveQuery}&quot;</span>.
                    </div>
                  )}

                {!isSearching &&
                  searchResults?.sections.map((section) => (
                    <div key={section.key} className="space-y-1">
                      <div className="px-3 pb-1 pt-3">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          {section.label}
                        </p>
                      </div>
                      <div className="space-y-1">
                        {section.items.map((item) => (
                          <Link
                            key={`${item.type}-${item.id}`}
                            href={item.href}
                            onClick={() => setIsSearchOpen(false)}
                            className="flex items-start justify-between gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{item.title}</p>
                              {(item.subtitle || item.meta) && (
                                <p className="truncate text-xs text-muted-foreground">
                                  {[item.subtitle, item.meta].filter(Boolean).join(' · ')}
                                </p>
                              )}
                            </div>
                            <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                              {item.type}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <NavHeader />
    </header>
  );
}
