import type { AdminOrderCreateFormController } from '@/app/features/orders/admin-create/use-admin-order-create-form';
import { money } from '@/app/features/orders/admin-create/utils';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { ImageIcon, Trash2 } from 'lucide-react';
import { ErrorText, SearchBox, SuggestionMenu } from './form-controls';

export function AdminOrderProductsSection({
  controller,
}: {
  controller: AdminOrderCreateFormController;
}) {
  const {
    items,
    productQuery,
    productSuggestions,
    isProductMenuOpen,
    errors,
    setProductQuery,
    setIsProductMenuOpen,
    addProduct,
    updateItem,
    removeItem,
  } = controller;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="text-base">Products</CardTitle>
          <span className="text-xs text-muted-foreground">{items.length} item(s)</span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <SearchBox
          label="Add product"
          value={productQuery}
          placeholder="Search product name or SKU"
          loading={productSuggestions.isLoading || productSuggestions.isFetching}
          onChange={(value) => {
            setProductQuery(value);
            setIsProductMenuOpen(true);
          }}
          onFocus={() => setIsProductMenuOpen(true)}
          onBlur={() => window.setTimeout(() => setIsProductMenuOpen(false), 150)}
        />
        <ErrorText message={errors.items} />
        <div className="relative">
          {isProductMenuOpen && productQuery.trim().length ? (
            <SuggestionMenu>
              {productSuggestions.data?.length ? (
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
                <div className="px-3 py-2 text-sm text-muted-foreground">
                  {productSuggestions.isLoading || productSuggestions.isFetching
                    ? 'Searching products...'
                    : 'No products found.'}
                </div>
              )}
            </SuggestionMenu>
          ) : null}
        </div>

        <div className="rounded-md border">
          <div className="hidden grid-cols-[minmax(220px,1fr)_96px_120px_120px_56px] gap-3 border-b bg-muted/40 px-3 py-2 text-xs font-semibold uppercase text-muted-foreground lg:grid">
            <span>Product</span>
            <span className="text-right">Qty</span>
            <span className="text-right">Unit price</span>
            <span className="text-right">Total</span>
            <span />
          </div>
          {items.length ? (
            <div className="divide-y">
              {items.map((item) => (
                <div
                  key={item.key}
                  className="grid gap-3 p-3 lg:grid-cols-[minmax(220px,1fr)_96px_120px_120px_56px] lg:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border bg-muted/30">
                      <ImageIcon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="line-clamp-2 font-medium leading-5">{item.name}</p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {item.sku || 'No SKU'}
                      </p>
                    </div>
                  </div>
                  <Input
                    type="number"
                    min={1}
                    className="text-left lg:text-right"
                    value={item.quantity}
                    onChange={(event) =>
                      updateItem(item.key, { quantity: Number(event.target.value || 1) })
                    }
                  />
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    className="text-left lg:text-right"
                    value={item.unit_price}
                    onChange={(event) =>
                      updateItem(item.key, { unit_price: Number(event.target.value || 0) })
                    }
                  />
                  <div className="font-semibold lg:text-right">
                    {money(item.quantity * item.unit_price)}
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeItem(item.key)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-3 py-10 text-center text-sm text-muted-foreground">
              Search and select products to build this order.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
