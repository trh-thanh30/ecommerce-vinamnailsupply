'use client';

import { formatCurrency, type OrderItem } from '@repo/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { cn } from '@repo/ui/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@repo/ui/tooltip';
import { ChevronDown, Package } from 'lucide-react';
import Image from 'next/image';
import { useId, useState } from 'react';

const fulfillmentStatusLabels: Record<NonNullable<OrderItem['fulfillment_status']>, string> = {
  PENDING: 'Pending',
  PROCESSING: 'Processing',
  SHIPPABLE: 'Ready to ship',
  PARTIALLY_CANCELLED: 'Partially cancelled',
  CANCELLED: 'Cancelled',
  SHIPPING: 'Shipping',
  DELIVERED: 'Delivered',
};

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
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const noteId = useId();
  const fulfillmentDotClass =
    item.fulfillment_status === 'DELIVERED'
      ? 'bg-emerald-500'
      : item.fulfillment_status === 'CANCELLED' || item.fulfillment_status === 'PARTIALLY_CANCELLED'
        ? 'bg-red-500'
        : item.fulfillment_status === 'PENDING'
          ? 'bg-amber-500'
          : 'bg-sky-500';
  const hasStatus = Boolean(
    item.fulfillment_status ||
    (item.refund_status && item.refund_status !== 'NONE') ||
    (item.refunded_qty ?? 0) > 0,
  );

  return (
    <article className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background">
      <div className="relative aspect-square w-full overflow-hidden bg-muted/20">
        {item.image_url ? (
          <Image
            src={item.image_url}
            alt={item.name}
            fill
            className="object-contain"
            sizes="(max-width: 767px) 100vw, 320px"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Package className="h-12 w-12 text-muted-foreground/60" aria-hidden="true" />
          </div>
        )}
      </div>
      <dl className="space-y-3 p-3">
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Product name</dt>
          <dd
            className="line-clamp-2 text-sm font-semibold leading-5 text-foreground [overflow-wrap:anywhere]"
            title={item.name}
          >
            {item.name}
          </dd>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">SKU</dt>
          <dd className="text-xs font-medium text-foreground [overflow-wrap:anywhere]">
            {item.sku || 'N/A'}
          </dd>
        </div>
        {item.attributes && Object.entries(item.attributes).length > 0 ? (
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Attributes</dt>
            <dd className="text-xs font-medium leading-5 text-foreground [overflow-wrap:anywhere]">
              {Object.entries(item.attributes)
                .map(([key, value]) => `${key}: ${value}`)
                .join(' · ')}
            </dd>
          </div>
        ) : null}
        <div className="grid grid-cols-3 gap-3">
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Price</dt>
            <dd className="text-sm font-semibold tabular-nums text-foreground [overflow-wrap:anywhere]">
              {formatCurrency(item.unit_price)}
            </dd>
          </div>
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Qty</dt>
            <dd className="text-sm font-semibold tabular-nums text-foreground [overflow-wrap:anywhere]">
              x {item.quantity}
            </dd>
          </div>
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Total</dt>
            <dd className="text-sm font-semibold tabular-nums text-foreground [overflow-wrap:anywhere]">
              {formatCurrency(item.total_price)}
            </dd>
          </div>
        </div>
        {item.line_note ? (
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Line note</dt>
            <dd>
              <button
                type="button"
                className="flex cursor-pointer items-center gap-1 rounded-sm text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                aria-expanded={isNoteOpen}
                aria-controls={noteId}
                onClick={() => setIsNoteOpen((previous) => !previous)}
              >
                View note
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    'h-3.5 w-3.5 transition-transform duration-200 motion-reduce:transition-none',
                    isNoteOpen && 'rotate-180',
                  )}
                />
              </button>
              <div
                id={noteId}
                aria-hidden={!isNoteOpen}
                className={cn(
                  'grid transition-[grid-template-rows,opacity] duration-200 ease-in-out motion-reduce:transition-none',
                  isNoteOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                )}
              >
                <div className="min-h-0 overflow-hidden">
                  <p className="whitespace-pre-wrap pt-2 text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]">
                    {item.line_note}
                  </p>
                </div>
              </div>
            </dd>
          </div>
        ) : null}
      </dl>
      {hasStatus ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border/70 px-3 py-3 text-xs text-muted-foreground">
          {item.fulfillment_status ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={cn('h-1.5 w-1.5 shrink-0 rounded-full', fulfillmentDotClass)}
              />
              Fulfillment: {fulfillmentStatusLabels[item.fulfillment_status]}
            </span>
          ) : null}
          {item.refund_status && item.refund_status !== 'NONE' ? (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-400" />
              {item.refund_status.toLowerCase().replaceAll('_', ' ')}
            </span>
          ) : null}
          {(item.refunded_qty ?? 0) > 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
              Refunded x{item.refunded_qty}
            </span>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

export function OrderItemsCard({ items }: { items: OrderItem[] }) {
  const [isExpanded, setIsExpanded] = useState(true);
  const contentId = useId();

  return (
    <TooltipProvider delayDuration={250}>
      <Card className="overflow-hidden rounded-2xl border-none shadow-xl shadow-gray-200/50">
        <CardHeader className="border-b p-0 md:p-0">
          <CardTitle className="text-xl font-semibold uppercase tracking-tight">
            <button
              type="button"
              aria-expanded={isExpanded}
              aria-controls={contentId}
              onClick={() => setIsExpanded((previous) => !previous)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-4 text-left uppercase focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary md:hidden"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Package className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                Order Items ({items.length})
              </span>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none',
                  isExpanded && 'rotate-180',
                )}
              />
            </button>
            <span className="hidden items-center gap-2 px-6 py-4 md:flex">
              <Package className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              Order Items ({items.length})
            </span>
          </CardTitle>
        </CardHeader>
        <div
          id={contentId}
          aria-hidden={!isExpanded}
          inert={!isExpanded}
          className={cn(
            'grid transition-[grid-template-rows,opacity] duration-200 ease-in-out motion-reduce:transition-none md:hidden',
            isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <CardContent className="max-h-[70dvh] overflow-y-auto p-0">
              <div className="md:hidden">
                <div className="space-y-3 p-4">
                  {items.map((item) => (
                    <OrderItemMobileCard key={item.id} item={item} />
                  ))}
                </div>
              </div>
            </CardContent>
          </div>
        </div>
        <CardContent className="hidden max-h-[70dvh] overflow-auto p-0 md:block">
          <table className="w-full min-w-[760px] table-fixed text-sm">
            <thead className="sticky top-0 z-10 border-b bg-background">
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
                      <span className="text-xs text-muted-foreground/50" aria-label="No line note">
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
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}
