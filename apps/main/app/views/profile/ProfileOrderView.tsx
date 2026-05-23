'use client';

import { reviewApi } from '@/app/api/review.api';
import {
  canRetryPayment,
  getLatestPayment,
  getPaymentMethodLabel,
  PaymentStatusBadge,
} from '@/app/components/orders/paymentMeta';
import { ProfileViewType, ViewTypeToggle } from '@/app/components/profile/ViewTypeToggle';
import ReviewForm from '@/app/components/reviews/ReviewForm';
import { useInfiniteOrders } from '@/app/hooks/useOrders';
import { cn, formatPrice } from '@/lib/utils';
import { OrderItem, OrderStatus, type CanReviewResponse, type Review } from '@repo/shared';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@repo/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import { useQueries } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Loader2,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import React, { useMemo, useState } from 'react';

interface ReviewingItem {
  productId: string;
  orderItemId: string;
  productName: string;
  existingReview?: Review;
}

const statusFilters = [
  { label: 'All Orders', value: '' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Processing', value: 'PROCESSING' },
  { label: 'In Transit', value: 'SHIPPING' },
  { label: 'Delivered', value: 'DELIVERED' },
  { label: 'Cancelled', value: 'CANCELLED' },
];

const getStatusConfig = (status: OrderStatus) => {
  switch (status) {
    case 'DELIVERED':
      return { color: 'text-green-500 bg-green-50', icon: CheckCircle2, label: 'Delivered' };
    case 'CONFIRMED':
      return { color: 'text-sky-500 bg-sky-50', icon: CheckCircle2, label: 'Confirmed' };
    case 'SHIPPING':
      return { color: 'text-blue-500 bg-blue-50', icon: Truck, label: 'In Transit' };
    case 'PROCESSING':
      return { color: 'text-orange-500 bg-orange-50', icon: Clock, label: 'Processing' };
    case 'PENDING':
      return { color: 'text-zinc-500 bg-zinc-50', icon: Clock, label: 'Pending' };
    case 'CANCELLED':
      return { color: 'text-red-500 bg-red-50', icon: XCircle, label: 'Cancelled' };
    default:
      return { color: 'text-zinc-500 bg-zinc-50', icon: AlertCircle, label: status };
  }
};

export default function ProfileOrderView() {
  const [activeFilter, setActiveFilter] = useState('');
  const [search, setSearch] = useState('');
  const [viewType, setViewType] = useState<ProfileViewType>('card');
  const [reviewingItem, setReviewingItem] = useState<ReviewingItem | null>(null);
  const router = useRouter();

  const {
    data: ordersResponse,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteOrders({
    status: activeFilter || undefined,
    q: search || undefined,
  });

  const orders = useMemo(
    () => ordersResponse?.pages.flatMap((page) => page.data) || [],
    [ordersResponse?.pages],
  );
  const reviewCheckItems = useMemo(
    () =>
      orders.flatMap((order) =>
        order.status === 'DELIVERED' ? (order.items || []).filter((item) => !!item.product_id) : [],
      ),
    [orders],
  );
  const reviewCheckQueries = useQueries({
    queries: reviewCheckItems.map((item) => ({
      queryKey: ['can-review', item.id],
      queryFn: () => reviewApi.checkCanReview(item.id),
      staleTime: 60_000,
    })),
  });
  const reviewEligibility = useMemo<Map<string, CanReviewResponse | undefined>>(() => {
    return new Map(
      reviewCheckItems.map((item, index) => [item.id, reviewCheckQueries[index]?.data]),
    );
  }, [reviewCheckItems, reviewCheckQueries]);

  const getReviewEligibility = (itemId: string) => reviewEligibility.get(itemId);

  const handleOrderClick = (orderCode: string) => {
    router.push(`/profile/orders/${orderCode}`);
  };

  const handleReviewClick = (e: React.MouseEvent, item: OrderItem) => {
    e.stopPropagation();
    if (!item.product_id) return;

    setReviewingItem({
      productId: item.product_id,
      orderItemId: item.id,
      productName: item.name,
      existingReview: reviewEligibility.get(item.id)?.review,
    });
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      <div className="flex w-full flex-col justify-between gap-6 border-b border-zinc-100 pb-10 lg:flex-row lg:items-end">
        <div className="flex flex-1 flex-col gap-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold text-primary-400 tracking-tight flex items-center gap-3">
              <Package className="text-primary-400 shrink-0" size={32} />
              My Orders
            </h1>
            <p className="text-sm text-zinc-500 font-medium">
              Track and manage your boutique purchases, delivery updates, and payment details
            </p>
          </div>

          {!isLoading && (
            <div className="relative w-full animate-in fade-in duration-500 lg:max-w-xl">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                size={18}
              />
              <input
                type="text"
                placeholder="Search orders..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-md border border-zinc-50 bg-white py-2 pr-4 pl-10 text-sm shadow-sm transition-all focus:border-primary-400 focus:ring-2 focus:ring-primary-400/20 focus:outline-none"
              />
            </div>
          )}
        </div>

        {!isLoading && (
          <ViewTypeToggle
            viewType={viewType}
            onViewTypeChange={setViewType}
            className="w-full animate-in fade-in duration-500 lg:w-auto"
          />
        )}
      </div>

      {!isLoading && (
        <div className="animate-in fade-in slide-in-from-top-2 duration-500 space-y-4">
          {/* Filters */}
          <div className="hidden sm:flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {statusFilters.map((filter) => (
              <button
                key={filter.label}
                onClick={() => setActiveFilter(filter.value)}
                className={cn(
                  'whitespace-nowrap px-6 py-2 rounded-full text-xs font-semibold transition-all border cursor-pointer',
                  activeFilter === filter.value
                    ? 'bg-primary-400 border-primary-400 text-white shadow-md shadow-zinc-200'
                    : 'bg-white border-zinc-100 text-primary-400 hover:border-primary-500 hover:text-primary-500',
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {/* Mobile Filters Dropdown */}
          <div className="sm:hidden block">
            <Select
              value={activeFilter || 'ALL'}
              onValueChange={(v) => setActiveFilter(v === 'ALL' ? '' : v)}
            >
              <SelectTrigger className="w-full bg-white border-zinc-100 rounded-xl h-12 focus:outline-none text-primary-400">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-zinc-100">
                {statusFilters.map((filter) => (
                  <SelectItem key={filter.label} value={filter.value || 'ALL'}>
                    {filter.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="py-24 flex flex-col items-center justify-center space-y-4">
          <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
          <p className="text-zinc-500 text-sm font-medium animate-pulse">Loading your orders...</p>
        </div>
      ) : orders.length > 0 ? (
        viewType === 'card' ? (
          <div className="space-y-4">
            {orders.map((order) => {
              const config = getStatusConfig(order.status);
              const latestPayment = getLatestPayment(order);
              const completedRefunds =
                order.refunds?.filter((refund) => refund.status === 'COMPLETED') ?? [];
              const hasFullRefund = completedRefunds.some(
                (refund) => refund.refund_type === 'FULL',
              );
              const hasPartialRefund = completedRefunds.some(
                (refund) => refund.refund_type === 'PARTIAL',
              );
              return (
                <div
                  key={order.id}
                  className="group bg-white border border-zinc-100 rounded-3xl overflow-hidden hover:shadow-xl hover:shadow-zinc-200/50 transition-all duration-500"
                >
                  <div className="p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-6 border-b border-zinc-50">
                      <div className="flex items-center justify-between sm:justify-start gap-4">
                        <div className="flex items-center gap-4">
                          <div
                            className={cn(
                              'w-10 h-10 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center shrink-0',
                              config.color,
                            )}
                          >
                            <config.icon size={20} className="sm:hidden" />
                            <config.icon size={22} className="hidden sm:block" />
                          </div>
                          <div>
                            <div className="text-sm sm:text-base font-semibold text-zinc-900">
                              {order.order_code}
                            </div>
                            {(hasFullRefund || hasPartialRefund) && (
                              <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                                <RotateCcw size={10} />
                                {hasFullRefund ? 'Refunded' : 'Partial Refund'}
                              </div>
                            )}
                            <div className="text-[10px] sm:text-xs text-zinc-400 font-medium">
                              {format(new Date(order.created_at), 'MMM dd, yyyy')}
                            </div>
                          </div>
                        </div>
                        <span
                          className={cn(
                            'sm:hidden inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium uppercase tracking-wider',
                            config.color,
                          )}
                        >
                          {config.label}
                        </span>
                      </div>

                      <div className="flex w-full items-center justify-between gap-3 rounded-2xl border border-primary-100/60 bg-primary-50/45 p-3 sm:w-auto sm:justify-end sm:border-0 sm:bg-transparent sm:p-0 md:gap-6">
                        <div className="hidden md:flex flex-col items-start">
                          <div className="text-[10px] text-zinc-400 uppercase font-semibold tracking-widest mb-1">
                            Payment
                          </div>
                          <div className="flex items-center gap-2">
                            <PaymentStatusBadge status={latestPayment?.status} />
                            <span className="text-xs font-semibold text-zinc-600">
                              {getPaymentMethodLabel(latestPayment?.payment_method)}
                            </span>
                          </div>
                        </div>
                        <div className="min-w-0 text-left sm:text-right">
                          <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-primary-400 transition-colors group-hover:text-primary-500 sm:text-xs sm:tracking-widest">
                            Total Amount
                          </div>
                          <div className="truncate text-lg font-semibold leading-none text-primary-400 transition-colors group-hover:text-primary-500">
                            £{formatPrice(Number(order.total_amount))}
                          </div>
                        </div>
                        <button
                          onClick={() => handleOrderClick(order.order_code)}
                          className="w-10 h-10 rounded-full border hover:cursor-pointer border-primary-100 bg-white flex items-center justify-center text-primary-400 hover:bg-primary-50 hover:text-primary-500 hover:border-primary-200 transition-all group-hover:translate-x-1 group-hover:text-primary-500 shrink-0 sm:border-zinc-50 sm:bg-transparent sm:group-hover:border-primary-100"
                        >
                          <ChevronRight size={20} />
                        </button>
                      </div>
                    </div>

                    {/* Items Preview */}
                    <div className="flex flex-col gap-4">
                      <div className="flex md:hidden items-center gap-2">
                        <PaymentStatusBadge status={latestPayment?.status} />
                        <span className="text-xs font-semibold text-zinc-600">
                          {getPaymentMethodLabel(latestPayment?.payment_method)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-4">
                        {order.items?.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-3 bg-zinc-50/50 p-3 rounded-2xl border border-zinc-100/50 w-full md:w-auto md:min-w-[300px]"
                          >
                            <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-white border border-zinc-100 shrink-0">
                              {item.image_url ? (
                                <Image
                                  src={item.image_url}
                                  alt={item.name}
                                  fill
                                  className="object-cover p-1"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-zinc-50">
                                  <Package size={16} className="text-primary-400" />
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <div className="text-xs font-semibold text-zinc-900 truncate">
                                  {item.name}
                                </div>
                                {item.refund_status === 'REFUNDED' && (
                                  <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-700">
                                    Refunded
                                  </span>
                                )}
                                {order.status === 'DELIVERED' &&
                                  getReviewEligibility(item.id)?.canReview && (
                                    <button
                                      onClick={(e) => handleReviewClick(e, item)}
                                      className="text-[10px] font-bold text-primary-400 uppercase tracking-wider hover:underline hover:cursor-pointer hover:text-primary-500 shrink-0"
                                    >
                                      {getReviewEligibility(item.id)?.mode === 'edit'
                                        ? 'Edit Review'
                                        : 'Review'}
                                    </button>
                                  )}
                              </div>
                              <div className="text-[10px] text-zinc-400 font-medium">
                                Qty: {item.quantity} • £{formatPrice(Number(item.unit_price))}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Retry Payment for PENDING orders */}
                    {canRetryPayment(order) && (
                      <div className="mt-4 pt-4 border-t border-zinc-50">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/retry-payment/${order.id}`);
                          }}
                          className="group relative flex w-full cursor-pointer items-center justify-between overflow-hidden rounded-xl bg-primary-400 px-6 py-2.5 text-center text-[10px] font-semibold uppercase tracking-widest text-white shadow-md shadow-primary-400/20 transition-all duration-500 ease-out hover:bg-primary-500 hover:shadow-primary-500/30 active:scale-[0.98] sm:w-auto sm:gap-4 sm:px-6 sm:text-xs"
                        >
                          <span className="relative z-10 flex items-center gap-2 transition-transform duration-500 group-hover:translate-x-1">
                            <RefreshCw
                              size={14}
                              className="shrink-0 transition-transform duration-700 group-hover:rotate-180"
                            />
                            Complete Payment
                          </span>
                          <div className="hidden h-px w-8 bg-white/20 transition-all duration-500 group-hover:w-12 sm:block" />
                          <span className="relative z-10 font-bold transition-transform duration-500 group-hover:scale-110 sm:text-sm">
                            £{formatPrice(Number(order.total_amount))}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-zinc-100 rounded-3xl overflow-hidden shadow-sm">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-zinc-50/50 border-zinc-100">
                  <TableHead className="w-37.5 text-zinc-400 uppercase text-[10px] font-bold tracking-widest pl-6">
                    Order ID
                  </TableHead>
                  <TableHead className="text-zinc-400 uppercase text-[10px] font-bold tracking-widest">
                    Date
                  </TableHead>
                  <TableHead className="text-zinc-400 uppercase text-[10px] font-bold tracking-widest">
                    Status
                  </TableHead>
                  <TableHead className="text-zinc-400 uppercase text-[10px] font-bold tracking-widest">
                    Payment Status
                  </TableHead>
                  <TableHead className="text-zinc-400 uppercase text-[10px] font-bold tracking-widest">
                    Payment Method
                  </TableHead>
                  <TableHead className="text-zinc-400 uppercase text-[10px] font-bold tracking-widest">
                    Items
                  </TableHead>
                  <TableHead className="text-right text-zinc-400 uppercase text-[10px] font-bold tracking-widest pr-6">
                    Total
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => {
                  const config = getStatusConfig(order.status);
                  const latestPayment = getLatestPayment(order);
                  const completedRefunds =
                    order.refunds?.filter((refund) => refund.status === 'COMPLETED') ?? [];
                  const hasFullRefund = completedRefunds.some(
                    (refund) => refund.refund_type === 'FULL',
                  );
                  const hasPartialRefund = completedRefunds.some(
                    (refund) => refund.refund_type === 'PARTIAL',
                  );
                  return (
                    <TableRow
                      key={order.id}
                      onClick={() => handleOrderClick(order.order_code)}
                      className="hover:bg-zinc-50/30 border-zinc-50 group cursor-pointer"
                    >
                      <TableCell className="font-semibold text-sm pl-6 py-4">
                        <div className="space-y-1">
                          <div>{order.order_code}</div>
                          {(hasFullRefund || hasPartialRefund) && (
                            <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-700">
                              <RotateCcw size={10} />
                              {hasFullRefund ? 'Refunded' : 'Partial Refund'}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-zinc-500 text-sm">
                        {format(new Date(order.created_at), 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider',
                            config.color,
                          )}
                        >
                          <config.icon size={12} />
                          {config.label}
                        </span>
                      </TableCell>
                      <TableCell>
                        <PaymentStatusBadge status={latestPayment?.status} />
                      </TableCell>
                      <TableCell className="text-zinc-500 text-sm font-semibold">
                        {getPaymentMethodLabel(latestPayment?.payment_method)}
                      </TableCell>
                      <TableCell className="text-zinc-500 text-sm">
                        {order.items?.length || 0} items
                      </TableCell>
                      <TableCell className="text-right font-bold text-sm pr-6">
                        £{formatPrice(Number(order.total_amount))}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )
      ) : (
        <div className="bg-primary-50/40 border border-dashed border-primary-50 py-24 flex flex-col items-center justify-center text-center rounded-3xl">
          <div className="w-12 h-12 rounded-full bg-white border border-zinc-100 flex items-center justify-center mb-6">
            <Package size={24} className="text-primary-400" />
          </div>
          <h3 className="text-sm font-semibold uppercase text-primary-400 mb-2">No Orders Found</h3>
          <p className="text-xs text-gray-500 font-medium mb-8">
            {search || activeFilter
              ? "We couldn't find any orders matching your filters."
              : "You haven't placed any orders yet."}
          </p>
          {(search || activeFilter) && (
            <button
              onClick={() => {
                setSearch('');
                setActiveFilter('');
              }}
              className="border hover:cursor-pointer rounded-xs border-primary-400 text-primary-400 px-8 py-4 text-xs font-semibold uppercase tracking-[0.2em] hover:bg-primary-400 hover:text-white transition-all shadow-sm"
            >
              Clear All Filters
            </button>
          )}
        </div>
      )}

      {hasNextPage && orders.length > 0 && (
        <div className="flex justify-center pt-8 pb-4">
          <button
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="group px-8 py-3 rounded-full border border-primary-200 bg-primary-50/50 text-primary-500 text-xs font-bold tracking-widest uppercase hover:bg-primary-50 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            {isFetchingNextPage ? (
              <Loader2 className="animate-spin" size={16} />
            ) : (
              <ChevronRight
                size={16}
                className="rotate-90 transition-transform group-hover:translate-y-0.5"
              />
            )}
            {isFetchingNextPage ? 'Loading...' : 'Load More Orders'}
          </button>
        </div>
      )}

      <Dialog open={!!reviewingItem} onOpenChange={(open) => !open && setReviewingItem(null)}>
        <DialogContent className="h-[100dvh] max-h-[100dvh] w-screen max-w-none overflow-x-hidden overflow-y-auto rounded-none border-none p-0 sm:h-auto sm:max-h-[90dvh] sm:w-[calc(100vw-2rem)] sm:max-w-3xl sm:rounded-3xl">
          <DialogHeader className="hidden">
            <DialogTitle>Review {reviewingItem?.productName}</DialogTitle>
          </DialogHeader>
          {reviewingItem && (
            <ReviewForm
              productId={reviewingItem.productId}
              orderItemId={reviewingItem.orderItemId}
              existingReview={reviewingItem.existingReview}
              onCancel={() => setReviewingItem(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
