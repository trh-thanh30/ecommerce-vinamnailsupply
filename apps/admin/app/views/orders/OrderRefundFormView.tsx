'use client';

import { MobileFormActions } from '@/app/components/ui/mobile-form-actions';
import { useUnsavedChangesGuard } from '@/app/hooks/use-unsaved-changes-guard';
import { DiscardButton, useDiscardConfirmation } from '@/app/components/ui/discard-button';

import { OrderStatusBadge } from '@/app/features/orders/components/OrderStatusBadge';
import {
  PaymentMethodBadge,
  PaymentStatusBadge,
} from '@/app/features/orders/components/PaymentMeta';
import {
  useFullRefundOutOfStock,
  useOrderDetail,
  usePartialRefundOutOfStock,
} from '@/app/features/orders/hooks/useOrders';
import {
  ApiError,
  resolveInvoiceNumber,
  resolveOrderDisplayNumber,
  summarizePayments,
  useToast,
  type OrderItem,
} from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Checkbox } from '@repo/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  ReceiptText,
  Search,
  RotateCcw,
  Save,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

type RefundMode = 'FULL' | 'PARTIAL';
type SelectedRefundItem = {
  quantity: number;
  return_to_inventory: boolean;
  restock_quantity: number;
};

export function OrderRefundFormView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderCodeParam = searchParams.get('order_code') ?? '';
  const { success: toastSuccess, error: toastError } = useToast();
  const [orderCodeInput, setOrderCodeInput] = useState('');
  const [orderCode, setOrderCode] = useState('');
  const [mode, setMode] = useState<RefundMode>('PARTIAL');
  const [reason, setReason] = useState('Out of stock');
  const [notifyCustomer, setNotifyCustomer] = useState(true);
  const [selectedRefundItems, setSelectedRefundItems] = useState<
    Record<string, SelectedRefundItem>
  >({});
  const [returnFullRefundToInventory, setReturnFullRefundToInventory] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const { data: order, isFetching } = useOrderDetail(orderCode);
  const fullRefund = useFullRefundOutOfStock();
  const partialRefund = usePartialRefundOutOfStock();
  const paymentSummary = order ? summarizePayments(order.payments ?? [], order.total_amount) : null;

  useEffect(() => {
    const nextOrderCode = orderCodeParam.trim().replace(/^#/, '');
    if (!nextOrderCode) return;

    setOrderCodeInput(nextOrderCode);
    setOrderCode(nextOrderCode);
    setSelectedRefundItems({});
  }, [orderCodeParam]);

  const refundableItems = useMemo(
    () => order?.items?.filter((item) => item.quantity - (item.refunded_qty ?? 0) > 0) ?? [],
    [order?.items],
  );
  const selectedItems = useMemo(
    () =>
      refundableItems
        .map((item) => ({ item, selection: selectedRefundItems[item.id] }))
        .filter((entry): entry is { item: OrderItem; selection: SelectedRefundItem } =>
          Boolean(entry.selection),
        ),
    [refundableItems, selectedRefundItems],
  );
  const selectedRefundAmount =
    Math.ceil(
      Math.round(
        selectedItems.reduce(
          (sum, { item, selection }) => sum + Number(item.unit_price) * selection.quantity,
          0,
        ) * 1e9,
      ) / 1e7,
    ) / 100;
  const completedRefundTotal =
    Math.ceil(
      Math.round(
        (order?.refunds
          ?.filter((refund) => refund.status === 'COMPLETED')
          .reduce((sum, refund) => sum + Number(refund.refund_amount), 0) ?? 0) * 1e9,
      ) / 1e7,
    ) / 100;
  const remainingRefundAmount = order
    ? Math.ceil(
        Math.round(Math.max(0, Number(order.total_amount) - completedRefundTotal) * 1e9) / 1e7,
      ) / 100
    : 0;
  const isSubmitting = fullRefund.isPending || partialRefund.isPending;
  const handleDiscard = () => {
    setMode('PARTIAL');
    setReason('Out of stock');
    setNotifyCustomer(true);
    setSelectedRefundItems({});
    setReturnFullRefundToInventory(false);
    setIsConfirmOpen(false);
  };
  const isDirty =
    mode !== 'PARTIAL' ||
    reason !== 'Out of stock' ||
    !notifyCustomer ||
    Object.keys(selectedRefundItems).length > 0 ||
    returnFullRefundToInventory;

  const headerActionsRef = useRef<HTMLDivElement>(null);
  const { requestBack } = useUnsavedChangesGuard({
    backHref: '/order-refunds',
    isDirty: isDirty,
    isSubmitting: isSubmitting,
  });
  const { requestDiscard, confirmationDialog } = useDiscardConfirmation(isDirty, handleDiscard);

  const handleLoadOrder = () => {
    const nextOrderCode = orderCodeInput.trim().replace(/^#/, '');
    setSelectedRefundItems({});
    setOrderCode(nextOrderCode);
  };

  const toggleItem = (item: OrderItem, checked: boolean) => {
    const remainingQty = item.quantity - (item.refunded_qty ?? 0);

    setSelectedRefundItems((current) => {
      if (!checked) {
        const next = { ...current };
        delete next[item.id];
        return next;
      }

      return {
        ...current,
        [item.id]: {
          quantity: Math.max(1, remainingQty),
          return_to_inventory: false,
          restock_quantity: 0,
        },
      };
    });
  };

  const updateSelectedItem = (item: OrderItem, patch: Partial<SelectedRefundItem>) => {
    const remainingQty = item.quantity - (item.refunded_qty ?? 0);

    setSelectedRefundItems((current) => {
      const currentSelection = current[item.id];
      if (!currentSelection) return current;

      const nextQuantity = Math.min(
        Math.max(1, patch.quantity ?? currentSelection.quantity),
        remainingQty,
      );
      const nextReturnToInventory =
        patch.return_to_inventory ?? currentSelection.return_to_inventory;
      const nextRestockQuantity = nextReturnToInventory
        ? Math.min(
            Math.max(0, patch.restock_quantity ?? currentSelection.restock_quantity),
            nextQuantity,
          )
        : 0;

      return {
        ...current,
        [item.id]: {
          quantity: nextQuantity,
          return_to_inventory: nextReturnToInventory,
          restock_quantity: nextRestockQuantity,
        },
      };
    });
  };

  const handleOpenConfirm = () => {
    if (!order) {
      toastError('Load an order before creating a refund');
      return;
    }

    if (!reason.trim()) {
      toastError('Refund reason is required');
      return;
    }

    if (mode === 'PARTIAL' && selectedItems.length === 0) {
      toastError('Select at least one refundable item');
      return;
    }

    setIsConfirmOpen(true);
  };

  const handleSubmit = async () => {
    if (!order) {
      toastError('Load an order before creating a refund');
      return;
    }

    if (!reason.trim()) {
      toastError('Refund reason is required');
      return;
    }

    try {
      if (mode === 'FULL') {
        await fullRefund.mutateAsync({
          order_code: order.order_code,
          reason: reason.trim(),
          notify_customer: notifyCustomer,
          return_to_inventory: returnFullRefundToInventory,
        });
      } else {
        const items = selectedItems.map(({ item, selection }) => ({
          order_item_id: item.id,
          quantity: selection.quantity,
          return_to_inventory: selection.return_to_inventory,
          restock_quantity: selection.return_to_inventory ? selection.restock_quantity : 0,
        }));

        if (!items.length) {
          toastError('Select at least one refundable item');
          return;
        }

        await partialRefund.mutateAsync({
          order_code: order.order_code,
          reason: reason.trim(),
          items,
          notify_customer: notifyCustomer,
        });
      }

      toastSuccess('Order refund created successfully');
      setIsConfirmOpen(false);
      router.push('/order-refunds');
    } catch (error) {
      toastError(error instanceof ApiError ? error.message : 'Failed to create order refund');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/order-refunds"
            onNavigate={(event) => {
              event.preventDefault();
              requestBack();
            }}
          >
            <Button variant="ghost" size="sm" className="mb-2 gap-2 pl-0">
              <ArrowLeft className="h-4 w-4" />
              Back to Refunds
            </Button>
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Create Order Refund</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a full or partial refund from an existing order.
          </p>
        </div>
      </div>

      {confirmationDialog}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Load Order
          </CardTitle>
          <CardDescription>Enter the order code before choosing refund items.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Input
              value={orderCodeInput}
              onChange={(event) => setOrderCodeInput(event.target.value)}
              placeholder="ORD000039"
              onKeyDown={(event) => {
                if (event.key === 'Enter') handleLoadOrder();
              }}
            />
            <Button
              type="button"
              disabled={!orderCodeInput.trim() || isFetching}
              onClick={handleLoadOrder}
            >
              {isFetching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Load Order
            </Button>
          </div>
        </CardContent>
      </Card>

      {orderCode && !isFetching && !order ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-lg border border-[#fecaca] bg-[#fef2f2] p-4 text-sm text-[#991b1b] dark:border-[#7f1d1d] dark:bg-[#450a0a] dark:text-[#fecaca]"
        >
          <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
          Order not found or unavailable.
        </div>
      ) : null}

      {order ? (
        <>
          <div ref={headerActionsRef} className="flex flex-col justify-end gap-2 sm:flex-row">
            <DiscardButton isDirty={isDirty} onDiscard={handleDiscard} disabled={isSubmitting}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Discard
            </DiscardButton>
            <Button onClick={handleOpenConfirm} disabled={isSubmitting}>
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              Create Refund
            </Button>
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ReceiptText className="h-5 w-5" />
                Order Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-4">
              <SummaryItem label="Order Code" value={`#${resolveOrderDisplayNumber(order)}`} />
              <SummaryItem
                label="Invoice Number"
                value={resolveInvoiceNumber(order.invoice_number)}
              />
              <SummaryItem label="Customer" value={order.receiver_name || 'Walk-in customer'} />
              <SummaryItem label="Total" value={`£${Number(order.total_amount).toFixed(2)}`} />
              <div className="space-y-2 rounded-lg border bg-surface-subtle p-3">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Status
                </p>
                <OrderStatusBadge status={order.status} />
              </div>
              <div className="space-y-2 rounded-lg border bg-surface-subtle p-3">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Payment
                </p>
                <div className="flex flex-wrap gap-2">
                  <PaymentStatusBadge status={paymentSummary?.status} />
                  <PaymentMethodBadge method={paymentSummary?.method} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Refund Setup</CardTitle>
              <CardDescription>
                Full refund uses the remaining refundable order amount. Partial refund lets you
                choose the exact quantity for each selected item.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Refund Type</Label>
                  <Select value={mode} onValueChange={(value) => setMode(value as RefundMode)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PARTIAL">Partial refund</SelectItem>
                      <SelectItem value="FULL">Full refund</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Estimated Refund Amount</Label>
                  <Input
                    readOnly
                    value={
                      mode === 'FULL'
                        ? `£${remainingRefundAmount.toFixed(2)}`
                        : `£${selectedRefundAmount.toFixed(2)}`
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="refund-reason">Reason</Label>
                <textarea
                  id="refund-reason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  className="min-h-28 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>

              <label className="flex items-center gap-3 rounded-md border px-3 py-3 text-sm">
                <Checkbox
                  checked={notifyCustomer}
                  onCheckedChange={(checked) => setNotifyCustomer(Boolean(checked))}
                />
                Notify customer by email and notification
              </label>
            </CardContent>
          </Card>

          {mode === 'PARTIAL' ? (
            <Card>
              <CardHeader>
                <CardTitle>Refund Items</CardTitle>
                <CardDescription>Select the item lines to refund.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {refundableItems.length ? (
                  refundableItems.map((item) => {
                    const remainingQty = item.quantity - (item.refunded_qty ?? 0);
                    const selection = selectedRefundItems[item.id];
                    return (
                      <label
                        key={item.id}
                        className="grid cursor-pointer gap-3 rounded-lg border p-4 sm:grid-cols-[24px_56px_minmax(0,1fr)_100px_120px_120px]"
                      >
                        <Checkbox
                          checked={Boolean(selection)}
                          onCheckedChange={(checked) => toggleItem(item, Boolean(checked))}
                        />
                        <div className="relative h-14 w-14 overflow-hidden rounded-md border bg-surface-subtle">
                          {item.image_url ? (
                            <Image
                              src={item.image_url}
                              alt={item.name}
                              fill
                              className="object-cover"
                              sizes="56px"
                              unoptimized
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                              No image
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{item.name}</p>
                          {item.sku ? (
                            <p className="mt-1 font-mono text-xs text-muted-foreground">
                              SKU: {item.sku}
                            </p>
                          ) : null}
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                            Available
                          </p>
                          <p className="mt-1 font-semibold">{remainingQty}</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                            Refund Qty
                          </p>
                          <Input
                            type="number"
                            min={1}
                            max={remainingQty}
                            value={selection?.quantity ?? ''}
                            disabled={!selection}
                            onChange={(event) =>
                              updateSelectedItem(item, {
                                quantity: Number(event.target.value) || 1,
                              })
                            }
                            onClick={(event) => event.stopPropagation()}
                            className="mt-1 h-8"
                          />
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                            Amount
                          </p>
                          <p className="mt-1 font-semibold text-emerald-600">
                            £{(Number(item.unit_price) * (selection?.quantity ?? 0)).toFixed(2)}
                          </p>
                        </div>
                      </label>
                    );
                  })
                ) : (
                  <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                    No refundable items remain on this order.
                  </p>
                )}
              </CardContent>
            </Card>
          ) : null}

          <MobileFormActions
            actionsRef={headerActionsRef}
            isDirty={isDirty}
            canSave={Boolean(order)}
            isSubmitting={isSubmitting}
            isBlocked={isConfirmOpen}
            onBack={requestBack}
            onDiscard={requestDiscard}
            onSave={handleOpenConfirm}
            saveLabel="Refund"
            backLabel="Back to refunds"
          />

          <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Confirm Refund</DialogTitle>
                <DialogDescription>
                  Review refund quantities and choose whether refunded products should be returned
                  to inventory.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="rounded-lg border bg-surface-subtle p-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm font-semibold text-muted-foreground">
                      Refund amount
                    </span>
                    <span className="text-xl font-bold text-emerald-600">
                      £
                      {mode === 'FULL'
                        ? remainingRefundAmount.toFixed(2)
                        : selectedRefundAmount.toFixed(2)}
                    </span>
                  </div>
                </div>

                {mode === 'FULL' ? (
                  <label className="flex items-start gap-3 rounded-lg border p-4 text-sm">
                    <Checkbox
                      checked={returnFullRefundToInventory}
                      onCheckedChange={(checked) =>
                        setReturnFullRefundToInventory(Boolean(checked))
                      }
                    />
                    <div>
                      <p className="font-semibold">Return all refunded quantities to inventory</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Use this only when the returned items are physically received or safe to
                        restock.
                      </p>
                    </div>
                  </label>
                ) : (
                  <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
                    {selectedItems.map(({ item, selection }) => (
                      <div key={item.id} className="rounded-lg border p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{item.name}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Refund qty: {selection.quantity} · Amount: £
                              {(Number(item.unit_price) * selection.quantity).toFixed(2)}
                            </p>
                          </div>
                          <label className="flex shrink-0 items-center gap-2 text-xs font-semibold">
                            <Checkbox
                              checked={selection.return_to_inventory}
                              onCheckedChange={(checked) =>
                                updateSelectedItem(item, {
                                  return_to_inventory: Boolean(checked),
                                  restock_quantity: checked ? selection.quantity : 0,
                                })
                              }
                            />
                            Restock
                          </label>
                        </div>

                        {selection.return_to_inventory ? (
                          <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_140px] sm:items-center">
                            <p className="text-xs text-muted-foreground">
                              Restock quantity cannot exceed refund quantity.
                            </p>
                            <Input
                              type="number"
                              min={0}
                              max={selection.quantity}
                              value={selection.restock_quantity}
                              onChange={(event) =>
                                updateSelectedItem(item, {
                                  restock_quantity: Number(event.target.value) || 0,
                                })
                              }
                            />
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsConfirmOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSubmit} disabled={isSubmitting}>
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  Confirm Refund
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      ) : null}
    </div>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1 rounded-lg border bg-surface-subtle p-3">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </p>
      <p className="wrap-break-word font-semibold">{value}</p>
    </div>
  );
}
