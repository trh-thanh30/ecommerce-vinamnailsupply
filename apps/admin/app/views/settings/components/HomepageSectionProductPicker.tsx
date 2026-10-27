'use client';

import { useInfiniteProducts } from '@/app/features/products/hooks/use-products';
import { useDebounce } from '@/app/hooks/use-debounce';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Skeleton } from '@repo/ui/skeleton';
import { Loader2, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { HomepageSectionProductCard } from './HomepageSectionProductCard';

interface HomepageSectionProductPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: string[];
  onChange: (value: string[]) => void;
  maxSelections: number;
  disabled?: boolean;
}

export function HomepageSectionProductPicker({
  open,
  onOpenChange,
  value,
  onChange,
  maxSelections,
  disabled = false,
}: HomepageSectionProductPickerProps) {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim(), 300);
  const scrollRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } = useInfiniteProducts(
    {
      q: debouncedSearch || undefined,
      status: 'ACTIVE',
      limit: 24,
      sort_by: 'name',
      sort: 'asc',
    },
    { enabled: open && !disabled },
  );

  const products = useMemo(() => data?.pages.flatMap((page) => page.data) ?? [], [data]);
  const selectedIds = useMemo(() => new Set(value), [value]);
  const limitReached = value.length >= maxSelections;

  useEffect(() => {
    const root = scrollRef.current;
    const target = loadMoreRef.current;
    if (!open || !root || !target) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { root, rootMargin: '0px 0px 240px 0px' },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, open]);

  const toggleProduct = (productId: string) => {
    if (selectedIds.has(productId)) {
      onChange(value.filter((id) => id !== productId));
      return;
    }
    if (!limitReached) onChange([...value, productId]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] w-[min(96vw,86rem)] max-w-none flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b px-5 py-4 pr-12 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <DialogTitle>Choose manual products</DialogTitle>
              <DialogDescription className="mt-1">
                Manual products appear first; the selected source fills the remaining spaces.
              </DialogDescription>
            </div>
            <Badge variant={limitReached ? 'destructive' : 'secondary'}>
              {value.length} / {maxSelections} selected
            </Badge>
          </div>
          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by product name or SKU"
              className="h-11 pl-9"
            />
          </div>
        </DialogHeader>

        <div
          ref={scrollRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-muted/20 p-4 [scrollbar-gutter:stable] sm:p-6"
        >
          {isLoading && products.length === 0 ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6">
              {Array.from({ length: 12 }).map((_, index) => (
                <Skeleton key={index} className="aspect-[0.68] rounded-xl" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="flex min-h-80 items-center justify-center rounded-xl border border-dashed bg-background text-center">
              <div>
                <p className="text-sm font-medium">No active products found</p>
                <p className="mt-1 text-xs text-muted-foreground">Try another name or SKU.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6">
              {products.map((product) => {
                const selected = selectedIds.has(product.id);
                return (
                  <HomepageSectionProductCard
                    key={product.id}
                    product={product}
                    selected={selected}
                    action="add"
                    disabled={disabled || (!selected && limitReached)}
                    onAction={() => toggleProduct(product.id)}
                  />
                );
              })}
            </div>
          )}

          <div ref={loadMoreRef} className="flex min-h-16 items-center justify-center pt-4">
            {isFetchingNextPage ? (
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading more products…
              </span>
            ) : hasNextPage ? (
              <span className="text-xs text-muted-foreground">Scroll to load more</span>
            ) : products.length > 0 ? (
              <span className="text-xs text-muted-foreground">All matching products loaded</span>
            ) : null}
          </div>
        </div>

        <DialogFooter className="border-t bg-background px-5 py-4 sm:px-6">
          <Button type="button" onClick={() => onOpenChange(false)}>
            Done selecting
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
