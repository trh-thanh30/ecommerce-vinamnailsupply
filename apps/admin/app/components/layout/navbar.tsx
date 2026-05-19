'use client';

import NavHeader from '@/app/components/ui/nav-header';
import { useCatalogSearch } from '@/app/features/catalog/hooks/use-catalog-search';
import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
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
    setIsSearchOpen(normalizedSearchValue.length >= 1);
  }, [normalizedSearchValue]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearchValue(normalizedSearchValue);
    }, 250);

    return () => clearTimeout(timeout);
  }, [normalizedSearchValue]);

  const showSearchPanel = isSearchOpen && effectiveQuery.length >= 1;
  const pageTitle = getPageTitle(pathname);

  return (
    <header className="sticky top-0 z-20 flex h-16 w-full shrink-0 items-center justify-between border-b bg-background/95 px-4 transform-[translateZ(0)] backdrop-blur transition-all md:px-6">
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

        <Popover open={showSearchPanel} onOpenChange={setIsSearchOpen}>
          <PopoverTrigger asChild>
            <div className="relative hidden w-full max-w-md md:block">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                onFocus={() => {
                  if (normalizedSearchValue.length >= 1) {
                    setIsSearchOpen(true);
                  }
                }}
                placeholder="Search products, orders, customers..."
                className="bg-muted/50 border-none pl-8 pr-9 focus-visible:ring-1"
              />
              {isSearching ? (
                <Loader2 className="absolute right-2.5 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
              ) : null}
            </div>
          </PopoverTrigger>
          <PopoverContent
            className="w-md h-[calc(100vh-10rem)] overflow-y-auto  p-2"
            align="start"
            sideOffset={8}
            onOpenAutoFocus={(event) => event.preventDefault()}
          >
            <div className="space-y-2">
              <div className="px-2 py-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Quick Search
                </p>
              </div>

              {isSearching && (
                <div className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm text-muted-foreground">
                  <Search className="h-4 w-4 animate-pulse" />
                  Searching...
                </div>
              )}

              {!isSearching && searchResults?.sections.length === 0 && (
                <div className="rounded-lg px-3 py-3 text-sm text-muted-foreground">
                  No results found for{' '}
                  <span className="font-medium">&quot;{effectiveQuery}&quot;</span>.
                </div>
              )}

              {!isSearching &&
                searchResults?.sections.map((section) => (
                  <div key={section.key} className="space-y-1">
                    <div className="px-2 pt-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em]  text-gray-800 underline border-t border-t-gray-200 pt-3.5">
                        {section.label}
                      </p>
                    </div>
                    <div className="space-y-1">
                      {section.items.map((item) => (
                        <Link
                          key={`${item.type}-${item.id}`}
                          href={item.href}
                          onClick={() => setIsSearchOpen(false)}
                          className="flex items-start justify-between gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-accent"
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
          </PopoverContent>
        </Popover>
      </div>
      <NavHeader />
    </header>
  );
}
