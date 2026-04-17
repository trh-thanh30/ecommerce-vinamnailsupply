'use client';

import { useOrderDetail, useUpdateOrderStatus } from '@/app/features/orders/hooks/useOrders';
import { formatDate, useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Skeleton } from '@repo/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  MapPin,
  Phone,
  Printer,
  Package,
  User,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import Link from 'next/link';
import { OrderStatusBadge } from '../../features/orders/components/OrderStatusBadge';
import { type OrderStatus, type OrderItem } from '@repo/shared';
import Image from 'next/image';
import {
  getLatestPayment,
  getPaymentMethodLabel,
  PaymentStatusBadge,
} from '../../features/orders/components/PaymentMeta';

interface OrderDetailViewProps {
  order_code: string;
}

const STATUS_OPTIONS: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPING',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
];

export function OrderDetailView({ order_code }: OrderDetailViewProps) {
  const { data: order, isLoading } = useOrderDetail(order_code);
  const updateStatus = useUpdateOrderStatus();
  const { success: toastSuccess, error: toastError } = useToast();
  const latestPayment = order ? getLatestPayment(order) : undefined;

  const handleStatusChange = async (newStatus: string) => {
    try {
      await updateStatus.mutateAsync({ order_code, status: newStatus as OrderStatus });
      toastSuccess('Order status updated successfully');
    } catch {
      toastError('Failed to update order status');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto pb-10">
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-48" />
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2 space-y-6">
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-muted-foreground space-y-4">
        <AlertCircle className="h-12 w-12 text-destructive/50" />
        <p className="text-lg font-medium">Order not found.</p>
        <Link href="/orders">
          <Button variant="outline">Back to Orders</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-20 px-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/orders">
            <Button
              variant="outline"
              size="icon"
              className="rounded-full shadow-sm hover:bg-primary/5"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-black tracking-tighter uppercase">
                Order #{order.order_code}
              </h1>
              <OrderStatusBadge status={order.status} className="h-6 px-3" />
            </div>
            <p className="text-sm text-muted-foreground font-medium flex items-center gap-2 mt-1">
              <Calendar className="h-3.5 w-3.5" />
              Placed on {formatDate(order.created_at, { showTime: true })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="font-bold gap-2">
            <Printer className="h-4 w-4" /> Print Invoice
          </Button>
          <div className="w-48">
            <Select
              defaultValue={order.status}
              onValueChange={handleStatusChange}
              disabled={updateStatus.isPending}
            >
              <SelectTrigger className="h-9 font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
                <SelectValue placeholder="Update Status" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((status) => (
                  <SelectItem
                    key={status}
                    value={status}
                    className="font-semibold text-xs tracking-wide"
                  >
                    {status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Content (Order Items & Summary) */}
        <div className="lg:col-span-2 space-y-8">
          {/* Order Items */}
          <Card className="border-none shadow-xl shadow-gray-200/50 overflow-hidden rounded-2xl">
            <CardHeader className="bg-muted/30 border-b py-4">
              <CardTitle className="text-base font-black flex items-center gap-2 uppercase tracking-tight">
                <Package className="h-4 w-4 text-primary" />
                Order Items ({order.items?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/10 border-b">
                    <tr>
                      <th className="px-6 py-3 text-left font-black text-muted-foreground text-[10px] uppercase tracking-widest">
                        Product
                      </th>
                      <th className="px-6 py-3 text-right font-black text-muted-foreground text-[10px] uppercase tracking-widest">
                        Price
                      </th>
                      <th className="px-6 py-3 text-center font-black text-muted-foreground text-[10px] uppercase tracking-widest">
                        Qty
                      </th>
                      <th className="px-6 py-3 text-right font-black text-muted-foreground text-[10px] uppercase tracking-widest">
                        Subtotal
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {order.items?.map((item: OrderItem) => (
                      <tr key={item.id} className="hover:bg-muted/5 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-4">
                            <div className="h-14 w-14 rounded-xl border bg-white flex items-center justify-center shrink-0 relative overflow-hidden shadow-sm group-hover:shadow-md transition-shadow">
                              {item.image_url ? (
                                <Image
                                  src={item.image_url}
                                  alt={item.name}
                                  fill
                                  className="object-contain p-1"
                                />
                              ) : (
                                <Package className="h-6 w-6 text-muted-foreground/30" />
                              )}
                            </div>
                            <div className="flex flex-col">
                              <span className="font-black text-sm text-gray-900 line-clamp-1">
                                {item.name}
                              </span>
                              {item.attributes && Object.entries(item.attributes).length > 0 && (
                                <span className="text-[10px] text-muted-foreground font-bold uppercase mt-0.5">
                                  {Object.entries(item.attributes)
                                    .map(([k, v]) => `${k}: ${v}`)
                                    .join(' | ')}
                                </span>
                              )}
                              <span className="text-[10px] text-primary/60 font-mono font-bold mt-1">
                                SKU: {item.sku || 'N/A'}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-gray-700 tracking-widest">
                          <span className="mr-1 text-[0.9em] opacity-70 font-medium font-sans">
                            $
                          </span>
                          {Number(item.unit_price).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="bg-secondary/50 px-2 py-0.5 rounded-lg font-black text-xs">
                            × {item.quantity}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right font-black text-gray-900 tracking-widest">
                          <span className="mr-1 text-[0.9em] opacity-70 font-medium font-sans">
                            $
                          </span>
                          {Number(item.total_price).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Payment Detail Details (Could be a summary card) */}
          <Card className="border-none shadow-xl shadow-gray-200/50 rounded-2xl">
            <CardHeader className="border-b py-4">
              <CardTitle className="text-base font-black flex items-center gap-2 uppercase tracking-tight">
                <CreditCard className="h-4 w-4 text-primary" />
                Cost Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4 max-w-sm ml-auto">
                <div className="flex justify-between text-sm items-center gap-4">
                  <span className="text-muted-foreground font-medium">Payment Status</span>
                  <PaymentStatusBadge status={latestPayment?.status} />
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground font-medium">Payment Method</span>
                  <span className="font-bold">
                    {getPaymentMethodLabel(latestPayment?.payment_method)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="font-bold tracking-widest">
                    <span className="mr-1 text-[0.9em] opacity-70 font-medium font-sans">$</span>
                    {Number(order.subtotal).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground font-medium">Shipping Fee</span>
                  <span className="font-bold text-blue-600 tracking-widest">
                    +<span className="mr-0.5 text-[0.9em] opacity-70 font-medium font-sans">$</span>
                    {Number(order.shipping_fee).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground font-medium">Discount</span>
                  <span className="font-bold text-red-600 tracking-widest">
                    -<span className="mr-0.5 text-[0.9em] opacity-70 font-medium font-sans">$</span>
                    {Number(order.discount_amount).toLocaleString()}
                  </span>
                </div>
                <div className="pt-4 border-t flex justify-between items-center mt-4">
                  <span className="font-black text-lg uppercase tracking-wider">Total</span>
                  <span className="font-black text-2xl text-emerald-600 tracking-widest">
                    <span className="mr-1 text-[0.9em] opacity-70 font-medium font-sans">$</span>
                    {Number(order.total_amount).toLocaleString()}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar (Customer Info & Status) */}
        <div className="space-y-8">
          {/* Customer Card */}
          <Card className="border-none shadow-xl shadow-gray-200/50 rounded-2xl overflow-hidden">
            <div className="h-2 w-full bg-primary" />
            <CardHeader>
              <CardTitle className="text-base font-black flex items-center gap-2 uppercase tracking-tight">
                <User className="h-4 w-4 text-primary" />
                Customer Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center font-black text-xl text-primary uppercase">
                  {order.receiver_name.charAt(0)}
                </div>
                <div className="flex flex-col">
                  <span className="font-black text-sm uppercase">{order.receiver_name}</span>
                  <span className="text-[10px] text-muted-foreground font-bold">
                    REGULAR CUSTOMER
                  </span>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-dashed">
                <div className="bg-muted/40 p-4 rounded-xl border">
                  <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2">
                    Payment Overview
                  </p>
                  <div className="flex items-center justify-between gap-3">
                    <PaymentStatusBadge status={latestPayment?.status} />
                    <span className="text-xs font-bold text-gray-700">
                      {getPaymentMethodLabel(latestPayment?.payment_method)}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <span className="text-xs font-bold text-gray-700">{order.receiver_phone}</span>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-gray-700 leading-relaxed">
                      {order.shipping_address}
                    </span>
                    <span className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">
                      Zip: {order.zip_code}
                    </span>
                  </div>
                </div>
                {order.note && (
                  <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 mt-2">
                    <p className="text-[10px] font-black text-amber-800 uppercase flex items-center gap-1.5 mb-1.5">
                      <AlertCircle className="h-3 w-3" /> Note from Customer
                    </p>
                    <p className="text-[11px] font-medium text-amber-900 leading-relaxed italic">
                      &quot;{order.note}&quot;
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions / Misc */}
          <Card className="bg-gray-900 text-white border-none shadow-xl rounded-2xl">
            <CardContent className="p-6 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                <span className="font-black text-sm uppercase tracking-wider">
                  Ready to process?
                </span>
              </div>
              <p className="text-[11px] text-gray-400 font-medium">
                Verify all items and customer info before updating the status to Shipping.
              </p>
              <Button className="w-full bg-white text-black hover:bg-gray-100 font-black text-xs uppercase h-10 mt-2">
                Send Order Confirmation Email
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
