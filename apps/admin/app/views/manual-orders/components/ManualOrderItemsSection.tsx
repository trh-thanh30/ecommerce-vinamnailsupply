import type { ManualOrderFormController } from '@/app/features/manual-orders/hooks/use-manual-order-form';
import type { DraftItem } from '@/app/features/manual-orders/types/manual-order-form.types';
import { money } from '@/app/features/manual-orders/utils/manual-order-form.utils';
import { useDropdown } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Loader2, MoreHorizontal, Pencil, Search, Trash2 } from 'lucide-react';
import { ManualOrderErrorText } from './ManualOrderFields';

export function ManualOrderItemsSection({ controller }: { controller: ManualOrderFormController }) {
  const {
    items,
    formErrors,
    isVoid,
    productQuery,
    productSuggestions,
    isProductMenuOpen,
    setProductQuery,
    setIsProductMenuOpen,
    addProduct,
    openItemEditor,
    removeItem,
  } = controller;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Items</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <Label>Add product</Label>
          <div className="relative mt-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9 pr-9"
              value={productQuery}
              disabled={isVoid}
              onFocus={() => setIsProductMenuOpen(true)}
              onBlur={() => window.setTimeout(() => setIsProductMenuOpen(false), 150)}
              onChange={(event) => {
                setProductQuery(event.target.value);
                setIsProductMenuOpen(true);
              }}
              placeholder="Type product name or SKU"
            />
            {productSuggestions.isLoading || productSuggestions.isFetching ? (
              <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
            ) : null}
          </div>
          <ManualOrderErrorText message={formErrors.items} />
          {isProductMenuOpen && productQuery.trim().length ? (
            <div className="absolute left-0 right-0 z-50 mt-1 max-h-80 overflow-auto rounded-md border bg-background shadow-lg">
              {productSuggestions.isLoading || productSuggestions.isFetching ? (
                <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Searching products...
                </div>
              ) : productSuggestions.data?.length ? (
                productSuggestions.data.map((product) => (
                  <button
                    key={`${product.product_id}-${product.variant_id || 'base'}`}
                    type="button"
                    className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-muted"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => addProduct(product)}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{product.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {product.sku || 'No SKU'}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-medium">
                      {money(product.unit_price)}
                    </span>
                  </button>
                ))
              ) : (
                <div className="px-3 py-2 text-sm text-muted-foreground">No products found.</div>
              )}
            </div>
          ) : null}
        </div>

        <div className="rounded-md border">
          <div className="hidden grid-cols-[minmax(220px,1fr)_72px_96px_116px_96px_88px] gap-3 border-b bg-muted/40 px-3 py-2 text-xs font-semibold uppercase text-muted-foreground lg:grid">
            <span>Name</span>
            <span className="text-right">Qty</span>
            <span className="text-right">Unit</span>
            <span>VAT</span>
            <span className="text-right">Total</span>
            <span className="text-center">Action</span>
          </div>

          {items.length ? (
            <div className="divide-y">
              {items.map((item, index) => (
                <div
                  key={item.key}
                  className="grid gap-3 p-3 lg:grid-cols-[minmax(220px,1fr)_72px_96px_116px_96px_88px] lg:items-center"
                >
                  <div className="min-w-0">
                    <p className="line-clamp-2 font-medium leading-5">{item.name}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">{item.sku || '-'}</p>
                    <ManualOrderErrorText message={formErrors[`items.${index}.name`]} />
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-sm lg:contents">
                    <ItemMetric label="Qty" value={String(item.quantity)} alignRight />
                    <ItemMetric label="Unit" value={money(item.unit_price)} alignRight />
                    <ItemMetric
                      label="VAT"
                      value={item.tax_category_name || item.tax_category_code || '-'}
                    />
                    <ItemMetric label="Total" value={money(item.total_price)} alignRight strong />
                  </div>

                  <div className="flex justify-end lg:justify-center">
                    <ManualOrderItemActions
                      item={item}
                      disabled={isVoid}
                      onEdit={openItemEditor}
                      onRemove={removeItem}
                    />
                  </div>

                  <div className="lg:hidden">
                    <ManualOrderErrorText message={formErrors[`items.${index}.quantity`]} />
                    <ManualOrderErrorText message={formErrors[`items.${index}.unit_price`]} />
                    <ManualOrderErrorText message={formErrors[`items.${index}.tax_amount`]} />
                    <ManualOrderErrorText message={formErrors[`items.${index}.total_price`]} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-3 py-10 text-center text-sm text-muted-foreground">No items.</div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ManualOrderItemActions({
  item,
  disabled,
  onEdit,
  onRemove,
}: {
  item: DraftItem;
  disabled?: boolean;
  onEdit: (item: DraftItem) => void;
  onRemove: (key: string) => void;
}) {
  const { isOpen, open, close, dropdownRef } = useDropdown();

  return (
    <div ref={dropdownRef}>
      <Popover open={isOpen} onOpenChange={(value) => (value ? open() : close())}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" disabled={disabled} title="Item actions">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="z-50 flex w-40 flex-col gap-1 p-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9 w-full justify-start gap-2 px-2"
            onClick={() => {
              onEdit(item);
              close();
            }}
          >
            <Pencil className="h-4 w-4" />
            Edit item
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9 w-full justify-start gap-2 px-2 text-destructive hover:text-destructive"
            onClick={() => {
              onRemove(item.key);
              close();
            }}
          >
            <Trash2 className="h-4 w-4" />
            Remove
          </Button>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function ItemMetric({
  label,
  value,
  alignRight,
  strong,
}: {
  label: string;
  value: string;
  alignRight?: boolean;
  strong?: boolean;
}) {
  return (
    <div className={alignRight ? 'lg:text-right' : undefined}>
      <p className="text-[11px] font-medium uppercase text-muted-foreground lg:hidden">{label}</p>
      <p className={strong ? 'font-semibold' : 'font-medium'}>{value}</p>
    </div>
  );
}
