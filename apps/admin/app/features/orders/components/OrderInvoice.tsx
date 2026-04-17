'use client';

import React from 'react';
import { type Order } from '@repo/shared';
import { formatDate } from '@repo/shared';

interface OrderInvoiceProps {
  order: Order;
}

export const OrderInvoice = React.forwardRef<HTMLDivElement, OrderInvoiceProps>(
  ({ order }, ref) => {
    return (
      <div ref={ref} className="p-8 bg-white text-black font-sans leading-relaxed">
        {/* Invoice Header */}
        <div className="flex justify-between items-start border-b-2 border-gray-100 pb-8 mb-8">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-gray-900 mb-2">INVOICE</h1>
            <p className="text-sm font-semibold text-primary uppercase tracking-widest">
              {order.order_code}
            </p>
          </div>
          <div className="text-right">
            <h2 className="text-xl font-bold uppercase tracking-wider">Ecommerce Base</h2>
            <p className="text-xs text-gray-500 mt-1">123 Tech Avenue, Innovation City</p>
            <p className="text-xs text-gray-500">contact@antigravity.shop | +1 (555) 000-1234</p>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-12 mb-10">
          <div>
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-3">
              Bill To:
            </h3>
            <p className="font-bold text-lg text-gray-900 uppercase">{order.receiver_name}</p>
            <p className="text-sm text-gray-600 mt-1">{order.shipping_address}</p>
            <p className="text-sm text-gray-600">Zip Code: {order.zip_code}</p>
            <p className="text-sm text-gray-600">Phone: {order.receiver_phone}</p>
          </div>
          <div className="text-right">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-3">
              Order Info:
            </h3>
            <div className="space-y-1">
              <p className="text-sm flex justify-between">
                <span className="text-gray-500 uppercase font-semibold">Date:</span>
                <span className="font-bold">{formatDate(order.created_at)}</span>
              </p>
              <p className="text-sm flex justify-between">
                <span className="text-gray-500 uppercase font-semibold">Status:</span>
                <span className="font-bold text-primary">{order.status}</span>
              </p>
              <p className="text-sm flex justify-between">
                <span className="text-gray-500 uppercase font-semibold">Payment:</span>
                <span className="font-bold uppercase">
                  {order.payments?.[0]?.payment_method || 'N/A'}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Items Table */}
        <table className="w-full mb-10 border-collapse">
          <thead>
            <tr className="border-b-2 border-gray-900">
              <th className="py-4 text-left font-black uppercase tracking-widest text-xs">
                Product Details
              </th>
              <th className="py-4 text-right font-black uppercase tracking-widest text-xs w-24">
                Price
              </th>
              <th className="py-4 text-center font-black uppercase tracking-widest text-xs w-20">
                Qty
              </th>
              <th className="py-4 text-right font-black uppercase tracking-widest text-xs w-28">
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {order.items?.map((item) => (
              <tr key={item.id} className="text-sm">
                <td className="py-4">
                  <div className="font-bold text-gray-900 uppercase">{item.name}</div>
                  {item.sku && (
                    <div className="text-[10px] font-mono text-gray-400 mt-0.5">
                      SKU: {item.sku}
                    </div>
                  )}
                  {item.attributes && (
                    <div className="text-[10px] text-gray-500 mt-1 font-bold uppercase">
                      {Object.entries(item.attributes)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(' | ')}
                    </div>
                  )}
                </td>
                <td className="py-4 text-right font-semibold text-gray-600">
                  ${Number(item.unit_price).toLocaleString()}
                </td>
                <td className="py-4 text-center font-bold text-gray-600">{item.quantity}</td>
                <td className="py-4 text-right font-black text-gray-900">
                  ${Number(item.total_price).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Summary */}
        <div className="flex justify-end">
          <div className="w-64 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500 font-semibold uppercase">Subtotal</span>
              <span className="font-bold">${Number(order.subtotal).toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500 font-semibold uppercase">Shipping</span>
              <span className="font-bold text-blue-600">
                +${Number(order.shipping_fee).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500 font-semibold uppercase">Discount</span>
              <span className="font-bold text-red-600">
                -${Number(order.discount_amount).toLocaleString()}
              </span>
            </div>
            <div className="pt-4 border-t-2 border-gray-900 flex justify-between items-center">
              <span className="font-black text-lg uppercase">Total</span>
              <span className="font-black text-2xl text-gray-900">
                ${Number(order.total_amount).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-24 pt-8 border-t border-gray-100 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">
            Thank you for your business!
          </p>
          <p className="text-[10px] text-gray-400">
            If you have any questions about this invoice, please contact us at
            support@antigravity.shop
          </p>
        </div>
      </div>
    );
  },
);

OrderInvoice.displayName = 'OrderInvoice';
