'use client';

import { useProducts } from '@/app/features/products/hooks/use-products';
import { Badge } from '@/app/components/Badge';
import { Input } from '@repo/ui/input';
import { cn } from '@repo/ui/lib/utils';
import { ScrollArea } from '@repo/ui/scroll-area';
import { Skeleton } from '@repo/ui/skeleton';
import { Check, Package, Search, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useDebounce } from '@/app/hooks/use-debounce';

interface ProductMultiSelectProps {
  value?: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  selectedProducts?: ProductSelectOption[];
}

type ProductSelectOption = {
  id: string;
  name: string;
};

export function ProductMultiSelect({
  value = [],
  onChange,
  placeholder = 'Search products...',
  selectedProducts: initialSelectedProducts = [],
}: ProductMultiSelectProps) {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading } = useProducts({
    q: debouncedSearch || undefined,
    limit: 50,
  });

  const products = useMemo(() => data?.data ?? [], [data]);
  const productNameById = useMemo(() => {
    const map = new Map<string, string>();

    for (const product of initialSelectedProducts) {
      map.set(product.id, product.name);
    }

    for (const product of products) {
      map.set(product.id, product.name);
    }

    return map;
  }, [initialSelectedProducts, products]);

  const handleToggle = useCallback(
    (productId: string) => {
      onChange(
        value.includes(productId) ? value.filter((id) => id !== productId) : [...value, productId],
      );
    },
    [value, onChange],
  );

  const selectedProducts = useMemo(() => {
    return value.map((id) => ({
      id,
      name: productNameById.get(id) || `Product ${id.substring(0, 8)}`,
    }));
  }, [value, productNameById]);

  if (isLoading && !products.length) {
    return (
      <div className="w-full min-w-0 space-y-2 rounded-md border p-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-2 rounded-md border bg-card p-2">
      <div className="relative min-w-0">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 w-full min-w-0 pl-8 text-sm"
        />
      </div>

      {selectedProducts.length > 0 && (
        <div className="scrollbar-thin flex max-h-24 min-w-0 flex-wrap gap-1.5 overflow-y-auto p-1">
          {selectedProducts.map((product) => (
            <Badge
              key={product.id}
              variant="secondary"
              className="flex h-6 max-w-full min-w-0 items-center gap-1 pl-2 pr-1 text-xs font-normal"
            >
              <span className="min-w-0 max-w-[min(150px,calc(100vw-8rem))] truncate">
                {product.name}
              </span>
              <button
                type="button"
                onClick={() => handleToggle(product.id)}
                className="hover:bg-muted-foreground/20 rounded-full p-0.5 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      <ScrollArea className={cn('h-48', selectedProducts.length > 0 ? 'h-32' : 'h-48')}>
        <div className="min-w-0 space-y-1 py-1">
          {products.length === 0 ? (
            <div className="text-center py-6 text-sm text-muted-foreground">No products found.</div>
          ) : (
            <div className="divide-y divide-border/50">
              {products.map((product) => {
                const isSelected = value.includes(product.id);
                return (
                  <div
                    key={product.id}
                    className={cn(
                      'group flex min-w-0 cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 transition-colors hover:bg-muted/50',
                      isSelected && 'bg-primary/5',
                    )}
                    onClick={() => handleToggle(product.id)}
                  >
                    <div className="flex items-center justify-center w-4 h-4 border rounded-sm">
                      {isSelected && <Check className="h-3 w-3 text-primary" />}
                    </div>
                    <Package
                      className={cn(
                        'h-3.5 w-3.5 shrink-0',
                        isSelected ? 'text-primary' : 'text-muted-foreground',
                      )}
                    />
                    <span
                      className={cn(
                        'min-w-0 truncate text-sm',
                        isSelected ? 'font-medium text-primary' : 'text-foreground',
                      )}
                    >
                      {product.name}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
