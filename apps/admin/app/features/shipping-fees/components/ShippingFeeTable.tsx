'use client';

import { type Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import { formatCurrency, useToast, type ShippingRate } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { cn } from '@repo/ui/lib/utils';
import { Edit, Power, PowerOff, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  useDeleteShippingRate,
  useShippingCarriers,
  useShippingRates,
  useShippingServices,
  useShippingZones,
  useUpdateShippingRate,
} from '../hooks/use-shipping-fees';

function money(value: number | string) {
  return `\u00a3${Number(value).toFixed(2)}`;
}

function weight(value: number | string) {
  return Number(value).toFixed(2);
}

export function ShippingFeeTable() {
  const { isLoading: isLoadingZones } = useShippingZones();
  const { isLoading: isLoadingCarriers } = useShippingCarriers();
  const { isLoading: isLoadingServices } = useShippingServices();
  const {
    data: rates = [],
    isLoading: isLoadingRates,
    isFetching: isFetchingRates,
  } = useShippingRates();

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const deleteRate = useDeleteShippingRate();
  const updateRate = useUpdateShippingRate();
  const toast = useToast();

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, pageSize]);

  const filteredRates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return rates;

    return rates.filter((rate) =>
      [
        rate.zone?.name,
        rate.zone?.code,
        rate.service?.carrier?.name,
        rate.service?.name,
        rate.service?.code,
        rate.parcel_type,
        money(rate.price),
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    );
  }, [rates, searchQuery]);

  const pagedRates = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRates.slice(start, start + pageSize);
  }, [currentPage, filteredRates, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredRates.length / pageSize));

  const deleteShippingRate = useCallback(
    (rate: ShippingRate) => {
      deleteRate.mutate(rate.id, {
        onSuccess: () => toast.success('Rate deleted'),
        onError: (error) => toast.error(error instanceof Error ? error.message : 'Delete failed'),
      });
    },
    [deleteRate, toast],
  );

  const toggleShippingRateActive = useCallback(
    (rate: ShippingRate) => {
      updateRate.mutate(
        { id: rate.id, payload: { is_active: !rate.is_active } },
        {
          onSuccess: () => toast.success(rate.is_active ? 'Rate inactive' : 'Rate active'),
          onError: (error) => toast.error(error instanceof Error ? error.message : 'Update failed'),
        },
      );
    },
    [toast, updateRate],
  );

  const columns = useMemo<Column<ShippingRate>[]>(
    () => [
      {
        header: 'Zone',
        cell: (rate) => <span className="font-medium">{rate.zone?.name}</span>,
      },
      {
        header: 'Carrier',
        cell: (rate) => <span>{rate.service?.carrier?.name}</span>,
      },
      {
        header: 'Service',
        cell: (rate) => <span>{rate.service?.name}</span>,
      },
      {
        header: 'Parcel Type',
        cell: (rate) => <span>{rate.parcel_type}</span>,
      },
      {
        header: 'Weight',
        cell: (rate) => (
          <span>
            {weight(rate.weight_from)}-{weight(rate.weight_to)} kg
          </span>
        ),
      },
      {
        header: 'Price',
        cell: (rate) => <span className="font-semibold">{money(rate.price)}</span>,
      },
      {
        header: 'Status',
        cell: (rate) => (
          <span
            className={
              rate.is_active ? 'text-xs text-emerald-600' : 'text-xs text-muted-foreground'
            }
          >
            {rate.is_active ? 'Active' : 'Inactive'}
          </span>
        ),
      },
      {
        header: 'Actions',
        className: 'text-right',
        cell: (rate) => (
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              title={rate.is_active ? 'Set inactive' : 'Set active'}
              disabled={updateRate.isPending}
              onClick={() => toggleShippingRateActive(rate)}
            >
              {rate.is_active ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
            </Button>
            <Link href={`/shipping-fees/${rate.id}`}>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                title="Edit shipping rate"
                disabled={updateRate.isPending}
              >
                <Edit className="h-4 w-4" />
              </Button>
            </Link>
            <ConfirmDialog
              title="Delete shipping rate"
              description={`Delete ${rate.zone?.name ?? 'this zone'} / ${rate.service?.name ?? 'this service'} rate?`}
              trigger={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-destructive"
                  disabled={deleteRate.isPending || updateRate.isPending}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              }
              onConfirm={() => deleteShippingRate(rate)}
              confirmText="Delete"
            />
          </div>
        ),
      },
    ],
    [deleteRate.isPending, deleteShippingRate, toggleShippingRateActive, updateRate.isPending],
  );

  const renderMobileCard = (rate: ShippingRate) => (
    <article className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background">
      <dl className="space-y-3 p-3">
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Zone</dt>
          <dd className="text-sm font-semibold leading-5 [overflow-wrap:anywhere]">
            {rate.zone?.name || '—'}
          </dd>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Service</dt>
          <dd className="text-xs font-medium leading-5 [overflow-wrap:anywhere]">
            {rate.service?.carrier?.name} / {rate.service?.name}
          </dd>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Parcel</dt>
          <dd className="text-xs font-medium leading-5 [overflow-wrap:anywhere]">
            {rate.parcel_type}
          </dd>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Weight</dt>
            <dd className="text-xs font-medium leading-5 tabular-nums [overflow-wrap:anywhere]">
              {weight(rate.weight_from)}–{weight(rate.weight_to)} kg
            </dd>
          </div>
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Price</dt>
            <dd className="text-base font-semibold tabular-nums [overflow-wrap:anywhere]">
              {formatCurrency(rate.price)}
            </dd>
          </div>
        </div>
      </dl>
      <div className="flex flex-wrap items-center gap-1 border-t border-border/70 px-3 py-2">
        <p className="mr-auto inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <span
            aria-hidden="true"
            className={cn(
              'h-1.5 w-1.5 shrink-0 rounded-full',
              rate.is_active ? 'bg-emerald-500' : 'bg-amber-500',
            )}
          />
          {rate.is_active ? 'Active' : 'Inactive'}
        </p>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="h-10 shrink-0 gap-1.5 px-2"
          disabled={updateRate.isPending}
        >
          <Link href={`/shipping-fees/${rate.id}`}>
            <Edit className="h-4 w-4" />
            Edit
          </Link>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-10 w-10 shrink-0"
          title={rate.is_active ? 'Set inactive' : 'Set active'}
          aria-label={rate.is_active ? 'Set shipping rate inactive' : 'Set shipping rate active'}
          disabled={updateRate.isPending}
          onClick={() => toggleShippingRateActive(rate)}
        >
          {rate.is_active ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
        </Button>
        <ConfirmDialog
          title="Delete shipping rate"
          description={`Delete ${rate.zone?.name ?? 'this zone'} / ${rate.service?.name ?? 'this service'} rate?`}
          trigger={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-10 w-10 shrink-0 text-destructive hover:bg-destructive/10"
              aria-label="Delete shipping rate"
              disabled={deleteRate.isPending || updateRate.isPending}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          }
          onConfirm={() => deleteShippingRate(rate)}
          confirmText="Delete"
        />
      </div>
    </article>
  );

  return (
    <DataTableCard
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search shipping rates..."
      data={pagedRates}
      columns={columns}
      renderMobileCard={renderMobileCard}
      getRowId={(rate) => rate.id}
      isLoading={isLoadingRates || isLoadingZones || isLoadingCarriers || isLoadingServices}
      isFetching={isFetchingRates}
      emptyMessage="No shipping rates found."
      currentPage={currentPage}
      pageSize={pageSize}
      totalItems={filteredRates.length}
      totalPages={totalPages}
      onPageChange={setCurrentPage}
      onPageSizeChange={setPageSize}
    />
  );
}
