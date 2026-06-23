import {
  PaymentStatusBadge,
  getPaymentMethodLabel,
} from '@/app/features/orders/components/PaymentMeta';
import { mapStockActionToDisplayText } from '@/app/views/orders/utils/mapping-stock-action';
import type { Order, PaymentSummary } from '@repo/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { AlertCircle, Mail, MapPin, Package2, Phone, User } from 'lucide-react';
import { EditOrderCustomerInfoDialog } from './EditOrderCustomerInfoDialog';

export function OrderCustomerCard({
  order,
  customerEmail,
  paymentSummary,
}: {
  order: Order;
  customerEmail?: string;
  paymentSummary: PaymentSummary;
}) {
  const customerName = order.receiver_name || 'Walk-in customer';
  const isPickup = order.fulfillment_method === 'PICKUP';

  return (
    <Card className="overflow-hidden rounded-2xl border-none shadow-xl shadow-gray-200/50">
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-xl font-semibold uppercase tracking-tight">
            <User className="h-4 w-4 text-primary" />
            Customer Profile
          </CardTitle>
          <EditOrderCustomerInfoDialog order={order} />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-xl font-semibold uppercase text-primary">
            {customerName.charAt(0)}
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold uppercase md:text-lg">{customerName}</span>
            <span className="text-xs font-bold text-muted-foreground">REGULAR CUSTOMER</span>
          </div>
        </div>

        <div className="space-y-4 border-t border-dashed pt-4">
          <div className="rounded-xl border bg-white p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Payment Overview
            </p>
            <div className="flex items-center justify-between gap-3">
              <PaymentStatusBadge status={paymentSummary.status} />
              <span className="text-xs font-medium text-gray-700">
                {getPaymentMethodLabel(paymentSummary.method)}
              </span>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="text-xs font-semibold text-gray-700">
              {order.receiver_phone || 'No phone number'}
            </span>
          </div>
          {customerEmail ? (
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 break-all text-xs font-semibold text-gray-700">
                {customerEmail}
              </span>
            </div>
          ) : null}
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold leading-relaxed text-gray-700">
                {isPickup ? 'In-store pickup' : order.shipping_address || 'No shipping address'}
              </span>
              <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {isPickup ? 'Collected in store' : `Zip: ${order.zip_code || '-'}`}
              </span>
            </div>
          </div>
          {order.note ? (
            <div className="mt-2 rounded-xl border border-amber-100 bg-amber-50 p-4">
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase text-amber-800">
                <AlertCircle className="h-3 w-3" /> Note from Customer
              </p>
              <p className="text-xs font-medium italic leading-relaxed text-amber-900">
                &quot;{order.note}&quot;
              </p>
            </div>
          ) : null}
        </div>
        <div className="flex items-start gap-3">
          <Package2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold leading-relaxed text-gray-700">
              {mapStockActionToDisplayText(order.out_of_stock_action)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
