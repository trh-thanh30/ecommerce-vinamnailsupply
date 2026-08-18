'use client';

import React from 'react';
import { resolveInvoiceNumber, type Order } from '@repo/shared';
import { formatDate } from '@repo/shared';
import { cn } from '@repo/ui/lib/utils';

interface OrderInvoiceProps {
  order: Order;
  variant?: 'print' | 'email';
}

export const OrderInvoice = React.forwardRef<HTMLDivElement, OrderInvoiceProps>(
  ({ order, variant = 'print' }, ref) => {
    const payment = order.payments?.[0];
    const isEmail = variant === 'email';
    const emailAccent = '#fd81c0';
    const vatAmount = Number(order.vat_amount ?? 0);
    const showVat = Boolean(order.vat_enabled) && vatAmount > 0;
    const vatLabel = order.vat_label?.trim() || 'VAT';

    return (
      <div
        ref={ref}
        className="bg-white p-8 font-sans text-gray-900 [print-color-adjust:exact] [-webkit-print-color-adjust:exact]"
      >
        {/* Invoice Header */}
        <div
          className={cn(
            'mb-8 flex items-start justify-between border-b pb-6',
            !isEmail && 'border-gray-200',
          )}
          style={isEmail ? { borderColor: 'rgba(253, 129, 192, 0.35)' } : undefined}
        >
          <div className="flex items-start gap-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={isEmail ? '/logo_pink.png' : '/logo_black.png'}
              alt="Ecommerce Base logo"
              className="h-16 w-16 object-contain"
            />
            <div>
              <h2 className="text-xl font-semibold tracking-tight">Ecommerce Base</h2>
              <p className="mt-1 text-xs font-medium text-gray-500">
                Invoice issued by Ecommerce Base
              </p>
              <p className="mt-1 text-xs text-gray-500">123 Tech Avenue, Innovation City</p>
              <p className="text-xs text-gray-500">
                ecommerce_base@moonshine.co.uk | +1 (555) 000-1234
              </p>
            </div>
          </div>
          <div className="space-y-1 text-right">
            <h1
              className="text-3xl font-semibold tracking-tight"
              style={isEmail ? { color: emailAccent } : undefined}
            >
              Invoice
            </h1>
            <p
              className={cn('font-mono text-sm font-medium', !isEmail && 'text-gray-700')}
              style={isEmail ? { color: emailAccent } : undefined}
            >
              {resolveInvoiceNumber(order.invoice_number)}
            </p>
            <p className="text-xs text-gray-500">
              {formatDate(order.invoice_issued_at ?? order.created_at)}
            </p>
          </div>
        </div>

        {/* Info Grid */}
        <div className="mb-8 grid grid-cols-2 gap-12">
          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">
              Bill To
            </h3>
            <p className="text-base font-semibold">{order.receiver_name || 'Walk-in customer'}</p>
            <p className="mt-1 text-sm text-gray-600">
              {order.fulfillment_method === 'PICKUP'
                ? 'In-store pickup'
                : order.shipping_address || 'No shipping address'}
            </p>
            {order.fulfillment_method !== 'PICKUP' ? (
              <p className="text-sm text-gray-600">Zip Code: {order.zip_code || '-'}</p>
            ) : null}
            {order.receiver_phone ? (
              <p className="text-sm text-gray-600">Phone: {order.receiver_phone}</p>
            ) : null}
          </div>
          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">
              Order Info
            </h3>
            <div className="space-y-1">
              <p className="flex justify-between text-sm">
                <span className="text-gray-500">Status</span>
                <span className="font-semibold capitalize">
                  {String(order.status).toLowerCase()}
                </span>
              </p>
              <p className="flex justify-between text-sm">
                <span className="text-gray-500">Payment method</span>
                <span className="font-semibold capitalize">
                  {payment?.payment_method ? String(payment.payment_method).toLowerCase() : 'N/A'}
                </span>
              </p>
              <p className="flex justify-between text-sm">
                <span className="text-gray-500">Payment status</span>
                <span className="font-semibold capitalize">
                  {payment?.status ? String(payment.status).toLowerCase() : 'N/A'}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Items Table */}
        <table className="mb-8 w-full border-collapse">
          <thead>
            <tr
              className={cn('border-y', !isEmail && 'border-gray-200 bg-gray-50')}
              style={
                isEmail
                  ? {
                      borderColor: 'rgba(253, 129, 192, 0.35)',
                      backgroundColor: 'rgba(253, 129, 192, 0.08)',
                    }
                  : undefined
              }
            >
              <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">
                Product Details
              </th>
              <th className="w-24 px-3 py-3 text-right text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">
                Price
              </th>
              <th className="w-20 px-3 py-3 text-center text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">
                Qty
              </th>
              <th className="w-28 px-3 py-3 text-right text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {order.items?.map((item) => (
              <tr key={item.id} className="text-sm">
                <td className="px-3 py-4">
                  <div className="font-semibold">{item.name}</div>
                  {item.sku && (
                    <div className="mt-0.5 font-mono text-[10px] text-gray-400">
                      SKU: {item.sku}
                    </div>
                  )}
                  {item.attributes && (
                    <div className="mt-1 text-[10px] font-medium text-gray-500">
                      {Object.entries(item.attributes)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(' | ')}
                    </div>
                  )}
                </td>
                <td className="px-3 py-4 text-right font-medium text-gray-600">
                  ${Number(item.unit_price).toLocaleString()}
                </td>
                <td className="px-3 py-4 text-center font-medium text-gray-600">{item.quantity}</td>
                <td className="px-3 py-4 text-right font-semibold">
                  ${Number(item.total_price).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Summary */}
        <div className="flex justify-end">
          <div
            className={cn(
              'w-72 space-y-3 rounded-md border p-4',
              !isEmail && 'border-gray-200 bg-gray-50',
            )}
            style={
              isEmail
                ? {
                    borderColor: 'rgba(253, 129, 192, 0.35)',
                    backgroundColor: 'rgba(253, 129, 192, 0.08)',
                  }
                : undefined
            }
          >
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Subtotal</span>
              <span className="font-semibold">${Number(order.subtotal).toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Shipping</span>
              <span className="font-semibold">+${Number(order.shipping_fee).toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Discount</span>
              <span className="font-semibold">
                -${Number(order.discount_amount).toLocaleString()}
              </span>
            </div>
            {showVat && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">{vatLabel}</span>
                <span className="font-semibold">${vatAmount.toLocaleString()}</span>
              </div>
            )}
            <div className="flex items-center justify-between border-t border-gray-200 pt-4">
              <span className="text-base font-semibold">Total</span>
              <span
                className="text-2xl font-semibold"
                style={isEmail ? { color: emailAccent } : undefined}
              >
                ${Number(order.total_amount).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-20 border-t border-gray-100 pt-6 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">
            Thank you for your business!
          </p>
          <p className="text-[10px] text-gray-400">
            This invoice was generated electronically. For support, contact
            ecommerce_base@moonshine.co.uk
          </p>
        </div>
      </div>
    );
  },
);

OrderInvoice.displayName = 'OrderInvoice';
