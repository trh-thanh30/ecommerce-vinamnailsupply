'use client';

import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@repo/ui/dialog';
import {
  Package,
  Clock,
  CheckCircle2,
  Truck,
  XCircle,
  X,
  AlertCircle,
  MapPin,
  CreditCard,
  Calendar,
  Loader2,
} from 'lucide-react';
import { cn, formatPrice } from '@/lib/utils';
import Image from 'next/image';
import { useOrder } from '@/app/hooks/useOrders';
import { OrderStatus, OrderItem } from '@repo/shared';
import { format } from 'date-fns';

interface OrderDetailDialogProps {
  orderId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReview?: (item: OrderItem) => void;
}

const getStatusConfig = (status: OrderStatus) => {
  switch (status) {
    case 'DELIVERED':
      return { color: 'text-green-500 bg-green-50', icon: CheckCircle2, label: 'Delivered' };
    case 'SHIPPING':
      return { color: 'text-blue-500 bg-blue-50', icon: Truck, label: 'In Transit' };
    case 'PROCESSING':
    case 'CONFIRMED':
      return { color: 'text-orange-500 bg-orange-50', icon: Clock, label: 'Processing' };
    case 'PENDING':
      return { color: 'text-zinc-500 bg-zinc-50', icon: Clock, label: 'Pending' };
    case 'CANCELLED':
      return { color: 'text-red-500 bg-red-50', icon: XCircle, label: 'Cancelled' };
    default:
      return { color: 'text-zinc-500 bg-zinc-50', icon: AlertCircle, label: status };
  }
};

export function OrderDetailDialog({
  orderId,
  open,
  onOpenChange,
  onReview,
}: OrderDetailDialogProps) {
  const { data: order, isLoading } = useOrder(orderId || '');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[100vw] sm:max-w-4xl w-full sm:w-[95vw] h-[100dvh] sm:h-auto sm:max-h-[90vh] overflow-x-hidden overflow-y-auto p-0 gap-0 border-none rounded-none sm:rounded-2xl flex flex-col">
        <DialogHeader className="p-4 sm:p-6 bg-white border-b border-zinc-100 sticky top-0 z-10 flex flex-row items-start sm:items-center justify-between space-y-0 min-w-0 shrink-0">
          <div className="flex items-center gap-3 min-w-0 overflow-hidden pr-8">
            <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center text-primary-400 shrink-0">
              <Package size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <DialogTitle className="text-lg sm:text-xl font-semibold text-primary-400 truncate">
                Order {order?.order_code || 'Details'}
              </DialogTitle>
              {order && (
                <p className="text-[10px] sm:text-xs text-zinc-400 font-medium truncate">
                  Placed on {format(new Date(order.created_at), 'MMM dd, yyyy • HH:mm')}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="p-2 hover:bg-zinc-50 rounded-lg transition-all text-zinc-400 hover:text-zinc-900 cursor-pointer active:scale-95"
          >
            <X size={20} />
          </button>
        </DialogHeader>

        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-4">
            <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
            <p className="text-zinc-500 text-sm font-medium animate-pulse">
              Fetching order details...
            </p>
          </div>
        ) : order ? (
          <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 flex-1 min-w-0 w-full overflow-x-hidden overflow-y-auto">
            {/* Status Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                className={cn(
                  'p-4 rounded-2xl border flex items-center gap-4 transition-all duration-500',
                  getStatusConfig(order.status)
                    .color.replace('text-', 'border-')
                    .replace('bg-', 'bg-'), // Simple hack for border/bg
                )}
              >
                <div
                  className={cn(
                    'w-10 h-10 rounded-xl flex items-center justify-center',
                    getStatusConfig(order.status).color,
                  )}
                >
                  {React.createElement(getStatusConfig(order.status).icon, { size: 20 })}
                </div>
                <div>
                  <div className="text-xs uppercase font-semibold tracking-widest text-zinc-400 mb-0.5">
                    Order Status
                  </div>
                  <div className="text-sm font-semibold text-zinc-900">
                    {getStatusConfig(order.status).label}
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-zinc-100 bg-white flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center text-primary-400">
                  <Calendar size={20} />
                </div>
                <div>
                  <div className="text-xs uppercase font-semibold tracking-widest text-zinc-400 mb-0.5">
                    Delivery Estimate
                  </div>
                  <div className="text-sm font-semibold text-zinc-900">3-5 Business Days</div>
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="bg-white rounded-2xl border border-zinc-100 overflow-hidden">
              <div className="px-5 py-4 border-b border-zinc-50 bg-zinc-50/30">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-primary-400 flex items-center gap-2">
                  <Package size={14} /> Order Items ({order.items?.length || 0})
                </h3>
              </div>
              <div className="divide-y divide-zinc-50">
                {order.items?.map((item, idx) => (
                  <div key={idx} className="p-4 flex items-center gap-4 group">
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-zinc-50 border border-zinc-100 shrink-0">
                      {item.image_url ? (
                        <Image
                          src={item.image_url}
                          alt={item.name}
                          fill
                          className="object-cover p-1 group-hover:scale-110 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package size={20} className="text-zinc-200" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-semibold text-zinc-900 truncate">
                          {item.name}
                        </div>
                        {order.status === 'DELIVERED' && (
                          <button
                            onClick={() => onReview?.(item)}
                            className="px-3 py-1 bg-primary-50 text-primary-400 text-[10px] font-bold uppercase tracking-wider rounded-lg hover:bg-primary-400 hover:text-white transition-all cursor-pointer"
                          >
                            Review
                          </button>
                        )}
                      </div>
                      <div className="text-[11px] text-zinc-400 font-medium">
                        SKU: {item.sku || 'N/A'} • Qty: {item.quantity}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-zinc-900">
                        £{formatPrice(Number(item.total_price))}
                      </div>
                      <div className="text-[10px] text-zinc-400 font-medium">
                        £{formatPrice(Number(item.unit_price))} ea
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Shipping Address */}
              <div className="bg-white rounded-2xl border border-zinc-100 p-5 space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-primary-400 flex items-center gap-2 mb-4">
                  <MapPin size={14} /> Shipping Information
                </h3>
                <div className="space-y-1.5">
                  <div className="text-sm font-semibold text-zinc-900">{order.receiver_name}</div>
                  <div className="text-xs text-zinc-500 leading-relaxed font-medium">
                    {order.shipping_address}
                    <br />
                    {order.zip_code}
                  </div>
                  <div className="text-xs text-zinc-500 font-medium pt-1">
                    {order.receiver_phone}
                  </div>
                </div>
              </div>

              {/* Summary */}
              <div className="bg-white rounded-2xl border border-zinc-100 p-5 space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-primary-400 flex items-center gap-2 mb-4">
                  <CreditCard size={14} /> Order Summary
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-xs font-medium text-zinc-500">
                    <span>Subtotal</span>
                    <span>£{formatPrice(Number(order.subtotal))}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-medium text-zinc-500">
                    <span>Shipping</span>
                    <span>£{formatPrice(Number(order.shipping_fee))}</span>
                  </div>
                  {Number(order.discount_amount) > 0 && (
                    <div className="flex justify-between items-center text-xs font-medium text-green-600">
                      <span>Discount</span>
                      <span>-£{formatPrice(Number(order.discount_amount))}</span>
                    </div>
                  )}
                  <div className="pt-3 border-t border-zinc-50 flex justify-between items-center">
                    <span className="text-sm font-semibold text-zinc-900">Total Amount</span>
                    <span className="text-lg font-semibold text-primary-400">
                      £{formatPrice(Number(order.total_amount))}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {order.note && (
              <div className="bg-primary-50/30 rounded-2xl border border-primary-50/50 p-5">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-primary-400 mb-2">
                  Order Note
                </h3>
                <p className="text-xs text-zinc-600 font-medium italic leading-relaxed">
                  &quot;{order.note}&quot;
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="py-20 text-center">
            <p className="text-zinc-500">Failed to load order details.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
