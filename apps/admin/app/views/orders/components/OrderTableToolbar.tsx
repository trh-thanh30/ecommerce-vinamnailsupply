'use client';

import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Button } from '@repo/ui/button';
import { DatePickerWithRange } from '@repo/ui/date-picker-with-range';
import {
  ArrowUpDown,
  X,
  Calendar,
  Banknote,
  Package,
  Clock,
  CheckCircle2,
  Settings2,
  Truck,
  PackageCheck,
  XCircle,
  History,
  CreditCard,
  Coins,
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
  dateRange,
  initialDateRange,
  onDateRangeChange,
}: OrderTableToolbarProps) {
  return (
    <div className="flex items-center gap-2">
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
        <SelectTrigger className="h-9 w-[210px] text-xs font-semibold gap-1.5">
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
          className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 border border-dashed transition-all"
          onClick={onSortClear}
          title="Clear sort"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      )}

      {/* Separator */}
      <div className="w-px h-6 bg-border" />

      {/* Status Filter Select */}
      <div className="flex items-center gap-1">
        <Select value={status} onValueChange={onStatusChange}>
          <SelectTrigger className="h-9 w-[185px] text-xs font-semibold">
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
            <SelectItem value="REFUNDED" className="text-xs font-medium">
              <div className="flex items-center gap-2 text-purple-600">
                <History className="h-3.5 w-3.5" />
                <span>Refunded</span>
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
        {status !== 'ALL' && (
          <Button
            variant="ghost"
            size="sm"
            className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 border border-dashed transition-all"
            onClick={() => onStatusChange('ALL')}
            title="Clear status filter"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      {/* Payment Filter Select */}
      <div className="flex items-center gap-1">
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
          <SelectTrigger className="h-9 w-[200px] text-xs font-semibold">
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
            className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 border border-dashed transition-all"
            onClick={() =>
              onPaymentFilterChange({ paymentStatus: undefined, paymentMethod: undefined })
            }
            title="Clear payment filter"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      {/* Separator */}
      <div className="w-px h-6 bg-border" />

      {/* Date Range Picker */}
      <div className="flex items-center gap-1">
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
          disabled={{ after: new Date() }}
        />
        {dateRange &&
          (dateRange.from !== initialDateRange?.from || dateRange.to !== initialDateRange?.to) && (
            <Button
              variant="ghost"
              size="sm"
              className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 border border-dashed transition-all"
              onClick={() => onDateRangeChange(initialDateRange)}
              title="Reset to default date range"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
      </div>
    </div>
  );
}
