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
              <span className="font-bold">{fee.country}</span>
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
        cell: (fee) => <span className="font-bold">${fee.base_fee}</span>,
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
    />
  );
}
