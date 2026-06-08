'use client';

import { useManualOrders } from '@/app/features/manual-orders/hooks/use-manual-orders';
import { useDebounce } from '@/app/hooks/use-debounce';
import { formatDate, type ManualOrderStatus } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Edit, FilePlus2, Loader2, RefreshCw, Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ManualOrderStatusBadge } from './components/ManualOrderStatusBadge';

function money(value: number) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
  }).format(value || 0);
}

export function ManualOrderListView() {
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'ALL' | ManualOrderStatus>('ALL');
  const debouncedQuery = useDebounce(query, 400);
  const params = useMemo(
    () => ({
      page,
      limit: 12,
      q: debouncedQuery || undefined,
      status: status === 'ALL' ? undefined : status,
      sort_by: 'created_at',
      sort: 'desc' as const,
    }),
    [debouncedQuery, page, status],
  );
  const { data, isLoading, isFetching, refetch } = useManualOrders(params);
  const orders = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Manual Orders</h1>
        </div>
        <Link href="/manual-orders/create">
          <Button className="w-full gap-2 sm:w-auto">
            <FilePlus2 className="h-4 w-4" />
            Create Manual Order
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader className="gap-3 border-b sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Orders</CardTitle>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-10 pl-9 sm:w-72"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Search invoice, code, customer"
              />
            </div>
            <Select
              value={status}
              onValueChange={(value) => {
                setStatus(value as 'ALL' | ManualOrderStatus);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-10 sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="SUBMITTED">Submitted</SelectItem>
                <SelectItem value="VOID">Void</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" className="h-10 w-10" onClick={() => refetch()}>
              {isFetching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Manual Code</th>
                  <th className="px-4 py-3 font-semibold">Invoice</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Invoice Date</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                      Loading manual orders...
                    </td>
                  </tr>
                ) : orders.length ? (
                  orders.map((order) => (
                    <tr key={order.id} className="border-t">
                      <td className="px-4 py-3 font-medium">{order.manual_order_code}</td>
                      <td className="px-4 py-3">{order.invoice_number}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{order.receiver_name}</div>
                        <div className="text-xs text-muted-foreground">{order.email}</div>
                      </td>
                      <td className="px-4 py-3">
                        <ManualOrderStatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {money(order.total_amount)}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDate(order.invoice_date)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/manual-orders/${order.manual_order_code}`}>
                          <Button variant="ghost" size="icon">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                      No manual orders found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
            <span className="text-muted-foreground">
              Page {pagination?.page ?? page} of {pagination?.totalPages ?? 1}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(current - 1, 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!pagination || page >= pagination.totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
