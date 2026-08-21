interface OrderPermanentDeleteConfirmContentProps {
  orderCode: string;
}

export function OrderPermanentDeleteConfirmContent({
  orderCode,
}: OrderPermanentDeleteConfirmContentProps) {
  return (
    <div className="space-y-3 text-left">
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-950">
        <p className="font-semibold text-red-600">This action cannot be undone.</p>
        <p className="mt-1 text-sm leading-5 text-red-500">
          Order <span className="font-mono font-semibold">#{orderCode}</span> and its related order
          records will be permanently removed.
        </p>
      </div>
      <p className="text-sm leading-5 text-muted-foreground">
        The released order number can then be allocated to a future order.
      </p>
    </div>
  );
}
