'use client';
import React, { useState } from 'react';
import { Search, Package, ChevronRight, Clock, CheckCircle2, Truck } from 'lucide-react';
import { cn } from '@/lib/utils';
import Image from 'next/image';

const MOCK_ORDERS = [
  {
    id: 'ORD-2026-001',
    date: 'March 10, 2026',
    status: 'Delivered',
    total: 125.0,
    items: [
      {
        name: 'CND Shellac Base Coat',
        price: 32.0,
        quantity: 1,
        image:
          'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/shellac-combo-400x400.jpg',
      },
      {
        name: 'Assorted Rhinestone Kit',
        price: 30.0,
        quantity: 2,
        image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2021/11/ARK-AB1.jpg',
      },
    ],
    statusColor: 'text-green-500 bg-green-50',
    icon: CheckCircle2,
  },
  {
    id: 'ORD-2026-002',
    date: 'March 11, 2026',
    status: 'In Transit',
    total: 45.5,
    items: [
      {
        name: 'Gelish – Top Coat',
        price: 19.99,
        quantity: 1,
        image:
          'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2017/05/81AijtuhAL._SY355_-300x355.jpg',
      },
    ],
    statusColor: 'text-blue-500 bg-blue-50',
    icon: Truck,
  },
  {
    id: 'ORD-2026-003',
    date: 'March 12, 2026',
    status: 'Processing',
    total: 89.0,
    items: [
      {
        name: 'DND DC Gel Base Coat',
        price: 18.0,
        quantity: 3,
        image:
          'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/DND-DC-Gel-Base-Coat-–-500ml--300x360.jpg',
      },
    ],
    statusColor: 'text-orange-500 bg-orange-50',
    icon: Clock,
  },
];

const statusFilters = ['All Orders', 'Processing', 'In Transit', 'Delivered', 'Cancelled'];

export default function MyOrdersPage() {
  const [activeFilter, setActiveFilter] = useState('All Orders');

  const filteredOrders =
    activeFilter === 'All Orders'
      ? MOCK_ORDERS
      : MOCK_ORDERS.filter((order) => order.status === activeFilter);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-primary-400 tracking-tight flex items-center gap-3">
            <Package className="text-primary-400 shrink-0" size={32} />
            My Orders
          </h1>
          <p className="text-sm text-zinc-500 font-medium">
            Track and manage your boutique purchases
          </p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
          <input
            type="text"
            placeholder="Search orders..."
            className="pl-10 pr-4 py-2 bg-white border border-zinc-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/20 focus:border-pink-500 transition-all w-full sm:w-64 shadow-sm"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {statusFilters.map((filter) => (
          <button
            key={filter}
            onClick={() => setActiveFilter(filter)}
            className={cn(
              'whitespace-nowrap px-4 py-2 rounded-full text-xs semibold transition-all border',
              activeFilter === filter
                ? 'bg-zinc-900 border-zinc-900 text-white shadow-md shadow-zinc-200'
                : 'bg-white border-zinc-100 text-zinc-500 hover:border-zinc-300 hover:text-zinc-900',
            )}
          >
            {filter}
          </button>
        ))}
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {filteredOrders.length > 0 ? (
          filteredOrders.map((order) => (
            <div
              key={order.id}
              className="group bg-white border border-zinc-100 rounded-3xl overflow-hidden hover:shadow-xl hover:shadow-zinc-200/50 transition-all duration-500"
            >
              <div className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-6 border-b border-zinc-50">
                  <div className="flex items-center gap-4">
                    <div
                      className={cn(
                        'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0',
                        order.statusColor,
                      )}
                    >
                      <order.icon size={22} />
                    </div>
                    <div>
                      <div className="text-sm semibold text-zinc-900">{order.id}</div>
                      <div className="text-xs text-zinc-400 font-medium">{order.date}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <div className="text-xs text-zinc-400 uppercase font-semibold tracking-widest mb-1">
                        Total Amount
                      </div>
                      <div className="text-lg semibold text-zinc-900">
                        £{order.total.toFixed(2)}
                      </div>
                    </div>
                    <button className="w-10 h-10 rounded-full border border-zinc-100 flex items-center justify-center text-zinc-400 hover:bg-pink-50 hover:text-pink-600 hover:border-pink-100 transition-all group-hover:translate-x-1">
                      <ChevronRight size={20} />
                    </button>
                  </div>
                </div>

                {/* Items Preview */}
                <div className="flex flex-wrap gap-4">
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-4 bg-zinc-50/50 p-3 rounded-2xl border border-zinc-100/50"
                    >
                      <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-white border border-zinc-100">
                        <Image src={item.image} alt={item.name} fill className="object-cover p-1" />
                      </div>
                      <div>
                        <div className="text-xs semibold text-zinc-900 max-w-[150px] truncate">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-zinc-400 font-medium">
                          Qty: {item.quantity} • £{item.price.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-white border border-zinc-100 rounded-3xl p-20 flex flex-col items-center text-center animate-in fade-in zoom-in duration-500">
            <div className="w-20 h-20 bg-zinc-50 rounded-full flex items-center justify-center mb-6">
              <Package size={40} className="text-zinc-200" />
            </div>
            <h3 className="text-xl semibold text-zinc-900 mb-2">
              No {activeFilter.toLowerCase()} found
            </h3>
            <p className="text-zinc-500 max-w-xs mb-8">
              It seems you don&apos;t have any orders with this status at the moment.
            </p>
            <button
              onClick={() => setActiveFilter('All Orders')}
              className="px-8 py-3 bg-zinc-900 text-white semibold rounded-2xl hover:bg-black transition-all shadow-lg shadow-zinc-200"
            >
              View All Orders
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
