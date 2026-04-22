'use client';

import { type Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import { useShippingFees, useDeleteShippingFee } from '../hooks/use-shipping-fees';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { useToast, type ShippingFee } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { MapPin, Trash2, Edit, Globe } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

export function ShippingFeeTable() {
  const { currentPage, pageSize, searchQuery, setSearchQuery, setCurrentPage, setPageSize } =
    useTableControls();

  const {
    data: fees,
    isLoading,
    isFetching,
  } = useShippingFees({
    country: searchQuery || undefined,
  });

  const deleteFee = useDeleteShippingFee();
  const { success: toastSuccess } = useToast();

  const columns = useMemo<Column<ShippingFee>[]>(
    () => [
      {
        header: 'Region',
        accessorKey: 'country',
        cell: (fee) => (
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center shrink-0">
              {fee.area ? (
                <MapPin className="h-4 w-4 text-primary" />
              ) : (
                <Globe className="h-4 w-4 text-primary" />
              )}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold">{fee.country}</span>
              <span className="text-xs text-muted-foreground">{fee.area || 'All Areas'}</span>
            </div>
          </div>
        ),
      },
      {
        header: 'Distance (km)',
        cell: (fee) => (
          <span className="text-sm">
            {fee.min_distance !== null && fee.max_distance !== null
              ? `${fee.min_distance} - ${fee.max_distance}`
              : 'N/A'}
          </span>
        ),
      },
      {
        header: 'Base Fee',
        accessorKey: 'base_fee',
        cell: (fee) => <span className="font-semibold">${fee.base_fee}</span>,
      },
      {
        header: 'Per Km Fee',
        accessorKey: 'per_km_fee',
        cell: (fee) => <span>${fee.per_km_fee || 0}</span>,
      },
      {
        header: 'Free Above',
        accessorKey: 'free_above',
        cell: (fee) => (
          <span className="text-gray-900-600 font-medium">
            {fee.free_above ? `$${fee.free_above}` : 'None'}
          </span>
        ),
      },
      {
        header: 'COD',
        accessorKey: 'cod_enabled',
        cell: (fee) => (
          <span className="text-sm font-medium">
            {fee.cod_enabled
              ? [
                  fee.cod_min_order_value ? `from $${fee.cod_min_order_value}` : null,
                  fee.cod_max_order_value ? `up to $${fee.cod_max_order_value}` : null,
                ]
                  .filter(Boolean)
                  .join(', ') || 'Enabled'
              : 'Disabled'}
          </span>
        ),
      },
      {
        header: 'Actions',
        className: 'text-right',
        cell: (fee) => (
          <div className="flex items-center justify-end gap-2">
            <Link href={`/shipping-fees/${fee.id}`}>
              <Button variant="ghost" size="icon">
                <Edit className="h-4 w-4" />
              </Button>
            </Link>
            <ConfirmDialog
              title="Delete Configuration"
              description={`Are you sure you want to delete this shipping fee configuration?`}
              trigger={
                <Button variant="ghost" size="icon" className="text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              }
              onConfirm={() => {
                deleteFee.mutate(fee.id, {
                  onSuccess: () => toastSuccess('Configuration deleted successfully'),
                });
              }}
              confirmText="Delete"
            />
          </div>
        ),
      },
    ],
    [deleteFee, toastSuccess],
  );

  return (
    <DataTableCard
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search by country..."
      data={fees ?? []}
      columns={columns}
      getRowId={(f) => f.id}
      isLoading={isLoading}
      isFetching={isFetching}
      emptyMessage="No shipping fees found."
      currentPage={currentPage}
      pageSize={pageSize}
      onPageChange={setCurrentPage}
      onPageSizeChange={setPageSize}
      renderMobileCard={(fee) => (
        <div className="overflow-hidden rounded-xl border bg-background shadow-sm">
          <div className="p-4 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded bg-primary/10 flex items-center justify-center shrink-0">
                  {fee.area ? (
                    <MapPin className="h-5 w-5 text-primary" />
                  ) : (
                    <Globe className="h-5 w-5 text-primary" />
                  )}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-lg leading-none">{fee.country}</span>
                  <span className="text-sm text-muted-foreground mt-1 truncate">
                    {fee.area || 'All Areas'}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 bg-muted/30 p-3 rounded-lg border border-border/50">
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                  Distance (km)
                </span>
                <span className="text-sm font-medium mt-0.5">
                  {fee.min_distance !== null && fee.max_distance !== null
                    ? `${fee.min_distance} - ${fee.max_distance}`
                    : 'N/A'}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                  Base Fee
                </span>
                <span className="text-sm font-bold text-primary mt-0.5">${fee.base_fee}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                  Per Km Fee
                </span>
                <span className="text-sm font-medium mt-0.5">${fee.per_km_fee || 0}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                  Free Above
                </span>
                <span className="text-sm font-semibold text-emerald-600 mt-0.5">
                  {fee.free_above ? `$${fee.free_above}` : 'None'}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                  COD
                </span>
                <span className="text-sm font-medium mt-0.5">
                  {fee.cod_enabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t bg-muted/5 px-4 py-2.5">
            <Link href={`/shipping-fees/${fee.id}`}>
              <Button variant="outline" size="sm" className="h-8 px-4 text-xs font-semibold">
                Edit
              </Button>
            </Link>
            <ConfirmDialog
              title="Delete Configuration"
              description={`Are you sure you want to delete the configuration for ${fee.country}?`}
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              }
              onConfirm={() => {
                deleteFee.mutate(fee.id, {
                  onSuccess: () => toastSuccess('Configuration deleted successfully'),
                });
              }}
              confirmText="Delete"
            />
          </div>
        </div>
      )}
    />
  );
}
