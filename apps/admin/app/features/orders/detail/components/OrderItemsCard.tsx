import type { OrderItem } from '@repo/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@repo/ui/tooltip';
import { Package } from 'lucide-react';
import Image from 'next/image';

function OrderItemImage({ item }: { item: OrderItem }) {
  return (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-white shadow-sm transition-shadow group-hover:shadow-md">
      {item.image_url ? (
        <Image src={item.image_url} alt={item.name} fill className="object-contain p-1" />
      ) : (
        <Package className="h-6 w-6 text-muted-foreground/30" />
      )}
    </div>
  );
}

function OrderItemMobileCard({ item }: { item: OrderItem }) {
  return (
    <div className="rounded-xl border border-border/70 bg-background p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <OrderItemImage item={item} />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-semibold">{item.name}</p>
          {item.attributes && Object.entries(item.attributes).length > 0 ? (
            <p className="mt-1 text-[10px] font-bold uppercase text-muted-foreground">
              {Object.entries(item.attributes)
                .map(([key, value]) => `${key}: ${value}`)
                .join(' | ')}
            </p>
          ) : null}
          <p className="mt-1 text-[11px] font-semibold text-primary/70">SKU: {item.sku || 'N/A'}</p>
        </div>
      </div>
      {item.line_note ? (
        <div className="mt-3 rounded-lg border border-amber-200/70 bg-amber-50/60 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-800/70">
            Line note
          </p>
          <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-gray-700">
            {item.line_note}
          </p>
        </div>
      ) : null}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className="rounded-lg bg-muted/40 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Price
          </p>
          <p className="mt-1 text-xs font-bold">£{Number(item.unit_price).toFixed(2)}</p>
        </div>
        <div className="rounded-lg bg-muted/40 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Qty
          </p>
          <p className="mt-1 text-xs font-bold">x {item.quantity}</p>
        </div>
        <div className="rounded-lg bg-muted/40 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Total
          </p>
          <p className="mt-1 text-xs font-bold">£{Number(item.total_price).toFixed(2)}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-wider">
        {item.refund_status && item.refund_status !== 'NONE' ? (
          <span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-700">
            {item.refund_status.replaceAll('_', ' ')}
          </span>
        ) : null}
        {item.fulfillment_status ? (
          <span className="rounded-full bg-zinc-100 px-2 py-1 text-zinc-700">
            {item.fulfillment_status.replaceAll('_', ' ')}
          </span>
        ) : null}
        {(item.refunded_qty ?? 0) > 0 ? (
          <span className="rounded-full bg-rose-50 px-2 py-1 text-rose-700">
            Refunded x{item.refunded_qty}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function OrderItemsCard({ items }: { items: OrderItem[] }) {
  return (
    <TooltipProvider delayDuration={250}>
      <Card className="overflow-hidden rounded-2xl border-none shadow-xl shadow-gray-200/50">
        <CardHeader className="border-b bg-gray-100 py-4">
          <CardTitle className="flex items-center gap-2 text-xl font-semibold uppercase tracking-tight">
            <Package className="h-4 w-4 text-primary" />
            Order Items ({items.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="md:hidden">
            <div className="space-y-3 p-4">
              {items.map((item) => (
                <OrderItemMobileCard key={item.id} item={item} />
              ))}
            </div>
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] table-fixed text-sm">
              <thead className="border-b bg-muted/10">
                <tr>
                  <th className="w-[37%] px-6 py-3 text-left text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Product
                  </th>
                  <th className="w-[13%] px-2 py-3 text-left text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Note
                  </th>
                  <th className="w-[12%] px-3 py-3 text-right text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Price
                  </th>
                  <th className="w-[7%] px-2 py-3 text-center text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Qty
                  </th>
                  <th className="w-[15%] px-2 py-3 text-center text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Fulfillment
                  </th>
                  <th className="w-[16%] px-6 py-3 text-right text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Subtotal
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item) => (
                  <tr key={item.id} className="group transition-colors hover:bg-muted/5">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <OrderItemImage item={item} />
                        <div className="min-w-0 flex-1">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="block cursor-default truncate text-xs font-semibold text-gray-900">
                                {item.name}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="max-w-xs break-words">
                              {item.name}
                            </TooltipContent>
                          </Tooltip>
                          {item.attributes && Object.entries(item.attributes).length > 0 ? (
                            <span className="mt-0.5 text-[10px] font-bold uppercase text-muted-foreground">
                              {Object.entries(item.attributes)
                                .map(([key, value]) => `${key}: ${value}`)
                                .join(' | ')}
                            </span>
                          ) : null}
                          <span className="mt-1 font-mono text-xs font-semibold text-primary/60">
                            SKU: {item.sku || 'N/A'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-4 align-middle">
                      {item.line_note ? (
                        <p className="whitespace-pre-wrap break-words text-xs leading-5 text-gray-600">
                          {item.line_note}
                        </p>
                      ) : (
                        <span
                          className="text-xs text-muted-foreground/50"
                          aria-label="No line note"
                        >
                          —
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-4 text-right text-xs font-bold tracking-widest text-gray-700">
                      <span className="mr-1 font-mono text-xs font-medium opacity-70">£</span>
                      {Number(item.unit_price).toFixed(2)}
                    </td>
                    <td className="px-2 py-4 text-center text-nowrap">
                      <span className="rounded-lg px-2 py-0.5 text-xs font-bold text-gray-700">
                        x {item.quantity}
                      </span>
                      {(item.refunded_qty ?? 0) > 0 ? (
                        <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-rose-600">
                          Refunded x{item.refunded_qty}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-2 py-4 text-center">
                      <div className="flex flex-col items-center gap-1">
                        {item.fulfillment_status ? (
                          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-700">
                            {item.fulfillment_status.replaceAll('_', ' ')}
                          </span>
                        ) : null}
                        {item.refund_status && item.refund_status !== 'NONE' ? (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                            {item.refund_status.replaceAll('_', ' ')}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right text-xs font-bold tracking-widest text-gray-700">
                      <span className="mr-1 font-mono text-xs font-medium opacity-70">£</span>
                      {Number(item.total_price).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}
