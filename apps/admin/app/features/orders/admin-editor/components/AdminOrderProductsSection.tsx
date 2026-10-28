import { Badge } from '@/app/components/Badge';
import type { AdminOrderEditorController } from '@/app/features/orders/admin-editor/model/controller';
import type { AdminOrderPriceBook } from '@/app/features/orders/admin-editor/model/types';
import { getPriceBookUnitPrice } from '@/app/features/orders/admin-editor/utils/price-book';
import { money } from '@/app/features/orders/admin-editor/utils/utils';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { NumericInput } from '@repo/ui/numeric-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Plus, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { ErrorText, SearchBox, SuggestionMenu } from './form-controls';

export function AdminOrderProductsSection({
  controller,
}: {
  controller: AdminOrderEditorController;
}) {
  const {
    items,
    priceBook,
    productQuery,
    productSuggestions,
    isProductMenuOpen,
    errors,
    setProductQuery,
    changePriceBook,
    setIsProductMenuOpen,
    addProduct,
    addAnotherLine,
    updateItem,
    removeItem,
  } = controller;
  const canEditItems = controller.canEditField('items');
  const canChangePriceBook = controller.canEditField('price_book');

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-base">Products</CardTitle>
            <Badge variant="secondary">{items.length} item(s)</Badge>
          </div>

          {controller.canShowField('price_book') ? (
            <div className="w-full sm:w-80">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Price book
              </label>
              <Select
                value={priceBook}
                disabled={!canChangePriceBook}
                onValueChange={(value) => changePriceBook(value as AdminOrderPriceBook)}
              >
                <SelectTrigger className="h-9 w-full" aria-label="Price book">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="WHOLESALE">Wholesale price</SelectItem>
                  <SelectItem value="NORMAL">Normal price</SelectItem>
                </SelectContent>
              </Select>
              <p className="mt-1 text-[11px] leading-4 text-muted-foreground">
                Changing this reprices all lines and resets manual price edits
              </p>
            </div>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {canEditItems ? (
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
        ) : (
          <div className="rounded-md border border-slate-200 bg-surface-subtle px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
            Product lines are locked for this order lifecycle.
          </div>
        )}
        <ErrorText message={errors.items} />
        <div className="relative">
          {isProductMenuOpen && productQuery.trim().length ? (
            <SuggestionMenu>
              {productSuggestions.data?.length ? (
                productSuggestions.data.map((product) => {
                  const selectedUnitPrice = getPriceBookUnitPrice(product, priceBook);
                  const usesNormalFallback =
                    priceBook === 'WHOLESALE' && !product.wholesale_available;

                  return (
                    <button
                      key={`${product.product_id}-${product.variant_id || 'base'}`}
                      type="button"
                      className="grid min-w-100 w-full cursor-pointer grid-cols-[44px_minmax(180px,1fr)_124px] items-center gap-3 px-3 py-2 text-left hover:bg-muted sm:min-w-0"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => addProduct(product)}
                    >
                      <Image
                        className="rounded-sm object-cover"
                        width={40}
                        height={40}
                        src={product?.image_url || '/logo_black.png'}
                        alt={product.label}
                      />
                      <div className="min-w-0">
                        <span className="block truncate font-medium">{product.label}</span>
                        <span className="mt-1 block truncate text-xs text-muted-foreground">
                          {`SKU: ${product.sku}`}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-sm font-medium">
                          {money(selectedUnitPrice)}
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          Stock {product.quantity_available}
                        </span>
                        {usesNormalFallback ? (
                          <span className="mt-0.5 block text-[10px] leading-3 text-amber-700">
                            Wholesale unavailable – using normal price
                          </span>
                        ) : null}
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="px-3 py-8 text-sm text-center text-muted-foreground">
                  {productSuggestions.isLoading || productSuggestions.isFetching
                    ? 'Searching products...'
                    : 'No products found.'}
                </div>
              )}
            </SuggestionMenu>
          ) : null}
        </div>

        <div className="overflow-hidden rounded-md border">
          <div className="hidden grid-cols-[minmax(180px,1fr)_88px_120px_120px_44px] gap-3 border-b bg-background px-3 py-2 text-xs font-semibold uppercase text-muted-foreground md:grid">
            <span>Product</span>
            <span className="text-right">Qty</span>
            <span className="text-right">Unit price</span>
            <span className="text-right">Total</span>
            <span />
          </div>
          {items.length ? (
            <div
              className="max-h-[32rem] divide-y overflow-y-auto overscroll-contain"
              role="region"
              aria-label="Order product lines"
              tabIndex={0}
            >
              {items.map((item, index) => (
                <div
                  key={item.key}
                  className="grid gap-3 p-3 md:grid-cols-[minmax(180px,1fr)_88px_120px_120px_44px] md:items-center"
                >
                  <div className="flex min-w-0 items-start justify-between gap-3 md:justify-start">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md border bg-surface-subtle">
                        <Image
                          fill
                          sizes="48px"
                          className="object-cover"
                          src={item.image_url || '/logo_black.png'}
                          alt={item.name}
                        />
                      </div>

                      <div className="min-w-0">
                        <p className="line-clamp-2 font-medium leading-5">{item.name}</p>
                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          SKU: {item.sku || 'No SKU'}
                        </p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="mt-1 h-7 px-0 text-xs text-muted-foreground hover:bg-transparent hover:text-foreground"
                          disabled={!canEditItems}
                          onClick={() => addAnotherLine(item.key)}
                        >
                          <Plus className="mr-1 h-3.5 w-3.5" />
                          Add another line
                        </Button>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 md:hidden"
                      aria-label={`Remove ${item.name}`}
                      disabled={!canEditItems}
                      onClick={() => removeItem(item.key)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:contents">
                    <label className="space-y-1">
                      <span className="text-xs font-medium text-muted-foreground md:hidden">
                        Qty
                      </span>
                      <Input
                        type="number"
                        min={1}
                        className="h-9 w-full text-left md:h-8 md:text-right"
                        value={item.quantity}
                        disabled={!canEditItems}
                        onChange={(event) =>
                          updateItem(item.key, { quantity: Number(event.target.value || 1) })
                        }
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="text-xs font-medium text-muted-foreground md:hidden">
                        Unit price
                      </span>
                      <NumericInput
                        min={0}
                        step="0.01"
                        allowDecimals
                        useGrouping={false}
                        emptyValue={0}
                        className="h-9 w-full text-left md:h-8 md:text-right"
                        value={item.unit_price}
                        disabled={!canEditItems}
                        onValueChange={(value) =>
                          updateItem(item.key, { unit_price: value as number })
                        }
                      />
                    </label>

                    <div className="space-y-1">
                      <span className="text-xs font-medium text-muted-foreground md:hidden">
                        Total
                      </span>
                      <div className="flex h-9 items-center font-semibold md:h-auto md:justify-end">
                        {money(item.quantity * item.unit_price)}
                      </div>
                    </div>
                  </div>

                  <div className="hidden justify-end md:flex">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`Remove ${item.name}`}
                      disabled={!canEditItems}
                      onClick={() => removeItem(item.key)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <label className="space-y-1 md:col-span-5">
                    <span className="text-xs font-medium text-muted-foreground">
                      Line note
                      <span className="ml-1 font-normal">· visible on the customer invoice</span>
                    </span>
                    <Input
                      maxLength={500}
                      className="h-9"
                      placeholder="Optional details for this product line"
                      value={item.line_note}
                      disabled={!canEditItems}
                      onChange={(event) => updateItem(item.key, { line_note: event.target.value })}
                    />
                    <ErrorText message={errors[`items.${index}.line_note`]} />
                  </label>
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
