'use client';

import { Button } from '@repo/ui/button';
import { DatePickerWithRange } from '@repo/ui/date-picker-with-range';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import {
  ArrowUpDown,
  Banknote,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  CreditCard,
  Package,
  PackageCheck,
  RotateCw,
  Settings2,
  Truck,
  X,
  XCircle,
} from 'lucide-react';

interface OrderTableToolbarProps {
  // Sort props
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
  onSortClear: () => void;
  onSortChange: (field: string, order: 'asc' | 'desc') => void;

  // Status props
  status: string;
  onStatusChange: (status: string) => void;

  // Payment props
  paymentStatus?: string;
  paymentMethod?: string;
  onPaymentFilterChange: (filters: { paymentStatus?: string; paymentMethod?: string }) => void;

  // Source props
  source?: string;
  onSourceChange: (source?: string) => void;

  // Invoice props
  invoiceStatus?: string;
  onInvoiceStatusChange: (status?: string) => void;

  // Date props
  dateRange?: { from?: string; to?: string };
  initialDateRange?: { from?: string; to?: string };
  onDateRangeChange: (range: { from?: string; to?: string } | undefined) => void;
}

export function OrderTableToolbar({
  sortField,
  sortOrder,
  onSortClear,
  onSortChange,
  status,
  onStatusChange,
  paymentStatus,
  paymentMethod,
  onPaymentFilterChange,
  source,
  onSourceChange,
  invoiceStatus,
  onInvoiceStatusChange,
  dateRange,
  initialDateRange,
  onDateRangeChange,
}: OrderTableToolbarProps) {
  return (
    <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      {/* Sort Select */}
      <Select
        value={sortField && sortOrder ? `${sortField}__${sortOrder}` : 'none'}
        onValueChange={(val) => {
          if (val === 'none') {
            onSortClear();
          } else {
            const [field, order] = val.split('__');
            if (field) onSortChange(field, (order ?? 'desc') as 'asc' | 'desc');
          }
        }}
      >
        <SelectTrigger className="h-9 w-full text-xs font-semibold gap-1.5 sm:w-52.5">
          <ArrowUpDown className="h-3 w-3 text-muted-foreground shrink-0" />
          <SelectValue placeholder="Sort by..." />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none" className="text-xs font-medium text-muted-foreground">
            Default order
          </SelectItem>
          <SelectItem value="created_at__desc" className="text-xs font-medium">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Date — Newest first</span>
            </div>
          </SelectItem>
          <SelectItem value="created_at__asc" className="text-xs font-medium">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Date — Oldest first</span>
            </div>
          </SelectItem>
          <SelectItem value="total_amount__desc" className="text-xs font-medium">
            <div className="flex items-center gap-2">
              <Banknote className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Total — High to Low</span>
            </div>
          </SelectItem>
          <SelectItem value="total_amount__asc" className="text-xs font-medium">
            <div className="flex items-center gap-2">
              <Banknote className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Total — Low to High</span>
            </div>
          </SelectItem>
          <SelectItem value="items__desc" className="text-xs font-medium">
            <div className="flex items-center gap-2">
              <Package className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Items — Most first</span>
            </div>
          </SelectItem>
          <SelectItem value="items__asc" className="text-xs font-medium">
            <div className="flex items-center gap-2">
              <Package className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Items — Fewest first</span>
            </div>
          </SelectItem>
        </SelectContent>
      </Select>

      {/* Clear Sort Button */}
      {sortField && (
        <Button
          variant="ghost"
          size="sm"
          className="hidden h-9 w-9 border border-dashed p-0 text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive sm:inline-flex"
          onClick={onSortClear}
          title="Clear sort"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      )}

      {/* Separator */}
      <div className="hidden h-6 w-px bg-border sm:block" />

      {/* Status Filter Select */}
      <div className="flex min-w-0 items-center gap-1">
        <Select value={status} onValueChange={onStatusChange}>
          <SelectTrigger className="h-9 w-full text-xs font-semibold sm:w-46.25">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL" className="text-xs font-medium text-muted-foreground italic">
              All Statuses
            </SelectItem>
            <SelectItem value="PENDING" className="text-xs font-medium">
              <div className="flex items-center gap-2 italic">
                <Clock className="h-3.5 w-3.5" />
                <span>Pending</span>
              </div>
            </SelectItem>
            <SelectItem value="CONFIRMED" className="text-xs font-medium">
              <div className="flex items-center gap-2 text-sky-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Confirmed</span>
              </div>
            </SelectItem>
            <SelectItem value="PROCESSING" className="text-xs font-medium">
              <div className="flex items-center gap-2 text-amber-600">
                <Settings2 className="h-3.5 w-3.5 animate-spin-slow" />
                <span>Processing</span>
              </div>
            </SelectItem>
            <SelectItem value="SHIPPING" className="text-xs font-medium">
              <div className="flex items-center gap-2 text-indigo-600">
                <Truck className="h-3.5 w-3.5" />
                <span>Shipping</span>
              </div>
            </SelectItem>
            <SelectItem value="DELIVERED" className="text-xs font-medium">
              <div className="flex items-center gap-2 text-emerald-600">
                <PackageCheck className="h-3.5 w-3.5" />
                <span>Delivered</span>
              </div>
            </SelectItem>
            <SelectItem value="CANCELLED" className="text-xs font-medium">
              <div className="flex items-center gap-2 text-destructive">
                <XCircle className="h-3.5 w-3.5" />
                <span>Cancelled</span>
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
        {status !== 'ALL' && (
          <Button
            variant="ghost"
            size="sm"
            className="hidden h-9 w-9 border border-dashed p-0 text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive sm:inline-flex"
            onClick={() => onStatusChange('ALL')}
            title="Clear status filter"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      {/* Payment Filter Select */}
      <div className="flex min-w-0 items-center gap-1">
        <Select
          value={
            paymentStatus
              ? `status__${paymentStatus}`
              : paymentMethod
                ? `method__${paymentMethod}`
                : 'ALL'
          }
          onValueChange={(val) => {
            if (val === 'ALL') {
              onPaymentFilterChange({ paymentStatus: undefined, paymentMethod: undefined });
            } else if (val.startsWith('status__')) {
              const ps = val.replace('status__', '');
              onPaymentFilterChange({ paymentStatus: ps, paymentMethod: undefined });
            } else if (val.startsWith('method__')) {
              const pm = val.replace('method__', '');
              onPaymentFilterChange({ paymentMethod: pm, paymentStatus: undefined });
            }
          }}
        >
          <SelectTrigger className="h-9 w-full text-xs font-semibold sm:w-50">
            <SelectValue placeholder="All Payments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL" className="text-xs font-medium text-muted-foreground italic">
              All Payments
            </SelectItem>
            <SelectItem value="status__PAID" className="text-xs font-medium">
              <div className="flex items-center gap-2 text-emerald-600">
                <CreditCard className="h-3.5 w-3.5" />
                <span>Paid</span>
              </div>
            </SelectItem>
            <SelectItem value="status__PENDING" className="text-xs font-medium">
              <div className="flex items-center gap-2 text-amber-600">
                <Clock className="h-3.5 w-3.5" />
                <span>Unpaid / Pending</span>
              </div>
            </SelectItem>
            <SelectItem value="method__STRIPE" className="text-xs font-medium">
              <div className="flex items-center gap-2 text-sky-600">
                <CreditCard className="h-3.5 w-3.5" />
                <span>Stripe / Card</span>
              </div>
            </SelectItem>
            <SelectItem value="method__CASH_ON_DELIVERY" className="text-xs font-medium">
              <div className="flex items-center gap-2 text-amber-700">
                <Coins className="h-3.5 w-3.5" />
                <span>Cash on Delivery</span>
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
        {!!(paymentStatus || paymentMethod) && (
          <Button
            variant="ghost"
            size="sm"
            className="hidden h-9 w-9 border border-dashed p-0 text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive sm:inline-flex"
            onClick={() =>
              onPaymentFilterChange({ paymentStatus: undefined, paymentMethod: undefined })
            }
            title="Clear payment filter"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      <div className="flex min-w-0 items-center gap-1">
        <Select
          value={source || 'ALL'}
          onValueChange={(value) => onSourceChange(value === 'ALL' ? undefined : value)}
        >
          <SelectTrigger className="h-9 w-full text-xs font-semibold sm:w-40">
            <SelectValue placeholder="All Sources" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL" className="text-xs font-medium text-muted-foreground italic">
              All Sources
            </SelectItem>
            <SelectItem value="CLIENT" className="text-xs font-medium">
              Client
            </SelectItem>
            <SelectItem value="ADMIN" className="text-xs font-medium">
              Admin
            </SelectItem>
          </SelectContent>
        </Select>
        {source ? (
          <Button
            variant="ghost"
            size="sm"
            className="hidden h-9 w-9 border border-dashed p-0 text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive sm:inline-flex"
            onClick={() => onSourceChange(undefined)}
            title="Clear source filter"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>

      <div className="flex min-w-0 items-center gap-1">
        <Select
          value={invoiceStatus || 'ALL'}
          onValueChange={(value) => onInvoiceStatusChange(value === 'ALL' ? undefined : value)}
        >
          <SelectTrigger className="h-9 w-full text-xs font-semibold sm:w-42">
            <SelectValue placeholder="All Invoices" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL" className="text-xs font-medium text-muted-foreground italic">
              All Invoices
            </SelectItem>
            <SelectItem value="ISSUED" className="text-xs font-medium">
              Issued
            </SelectItem>
            <SelectItem value="NOT_ISSUED" className="text-xs font-medium">
              Not issued
            </SelectItem>
          </SelectContent>
        </Select>
        {invoiceStatus ? (
          <Button
            variant="ghost"
            size="sm"
            className="hidden h-9 w-9 border border-dashed p-0 text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive sm:inline-flex"
            onClick={() => onInvoiceStatusChange(undefined)}
            title="Clear invoice filter"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>

      {/* Separator */}
      <div className="hidden h-6 w-px bg-border sm:block" />

      {/* Date Range Picker */}
      <div className="flex w-full min-w-0 items-center gap-1 sm:w-auto">
        <DatePickerWithRange
          date={{
            from: dateRange?.from ? new Date(dateRange.from) : undefined,
            to: dateRange?.to ? new Date(dateRange.to) : undefined,
          }}
          setDate={(date) =>
            onDateRangeChange(
              date
                ? {
                    from: date.from ? date.from.toISOString() : undefined,
                    to: date.to ? date.to.toISOString() : undefined,
                  }
                : undefined,
            )
          }
          className="w-full sm:w-75 flex-1 [&>button]:w-full [&>button]:min-w-0 [&>button]:justify-start [&>button]:truncate [&>button]:text-xs"
          disabled={{ after: new Date() }}
        />

        {/* Reset to default date range */}
        {dateRange &&
          (dateRange.from !== initialDateRange?.from || dateRange.to !== initialDateRange?.to) && (
            <Button
              variant="ghost"
              size="sm"
              className="h-9 w-9 shrink-0 border border-dashed p-0 text-muted-foreground transition-all hover:bg-muted hover:text-foreground"
              onClick={() => onDateRangeChange(initialDateRange)}
              title="Reset to default range"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </Button>
          )}

        {/* Clear date filter */}
        {dateRange && (
          <Button
            variant="ghost"
            size="sm"
            className="h-9 w-9 shrink-0 border border-dashed p-0 text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive"
            onClick={() => onDateRangeChange(undefined)}
            title="Clear date filter"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}
