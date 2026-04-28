'use client';

import { type Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import { useToast, type ShippingRate } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { Edit, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  useDeleteShippingRate,
  useShippingCarriers,
  useShippingRates,
  useShippingServices,
  useShippingZones,
} from '../hooks/use-shipping-fees';
import { CreateShippingDialog, RateEditDialog } from './ShippingConfigDialogs';

type ShippingFeeTableProps = {
  createOpen: boolean;
  onCreateOpenChange: (open: boolean) => void;
};

function money(value: number | string) {
  return `£${Number(value).toFixed(2)}`;
}

function weight(value: number | string) {
  return Number(value).toFixed(2);
}

export function ShippingFeeTable({ createOpen, onCreateOpenChange }: ShippingFeeTableProps) {
  const { data: zones = [], isLoading: isLoadingZones } = useShippingZones();
  const { data: carriers = [], isLoading: isLoadingCarriers } = useShippingCarriers();
  const { data: services = [], isLoading: isLoadingServices } = useShippingServices();
  const {
    data: rates = [],
    isLoading: isLoadingRates,
    isFetching: isFetchingRates,
  } = useShippingRates();

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [editingRate, setEditingRate] = useState<ShippingRate | null>(null);
  const deleteRate = useDeleteShippingRate();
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
            <Button type="button" variant="ghost" size="icon" onClick={() => setEditingRate(rate)}>
              <Edit className="h-4 w-4" />
            </Button>
            <ConfirmDialog
              title="Delete shipping rate"
              description={`Delete ${rate.zone?.name ?? 'this zone'} / ${rate.service?.name ?? 'this service'} rate?`}
              trigger={
                <Button type="button" variant="ghost" size="icon" className="text-destructive">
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
    [deleteShippingRate],
  );

  const renderMobileCard = (rate: ShippingRate) => (
    <div className="rounded-lg border bg-background p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{rate.zone?.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {rate.service?.carrier?.name} / {rate.service?.name}
          </p>
        </div>
        <span
          className={rate.is_active ? 'text-xs text-emerald-600' : 'text-xs text-muted-foreground'}
        >
          {rate.is_active ? 'Active' : 'Inactive'}
        </span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
        <InfoBox label="Parcel" value={rate.parcel_type} />
        <InfoBox
          label="Weight"
          value={`${weight(rate.weight_from)}-${weight(rate.weight_to)} kg`}
        />
        <InfoBox label="Price" value={money(rate.price)} />
      </div>
      <div className="mt-3 flex justify-end gap-2 border-t pt-3">
        <Button type="button" variant="outline" size="sm" onClick={() => setEditingRate(rate)}>
          Edit
        </Button>
        <ConfirmDialog
          title="Delete shipping rate"
          description={`Delete ${rate.zone?.name ?? 'this zone'} / ${rate.service?.name ?? 'this service'} rate?`}
          trigger={
            <Button type="button" variant="ghost" size="icon" className="text-destructive">
              <Trash2 className="h-4 w-4" />
            </Button>
          }
          onConfirm={() => deleteShippingRate(rate)}
          confirmText="Delete"
        />
      </div>
    </div>
  );

  return (
    <>
      <CreateShippingDialog
        open={createOpen}
        onOpenChange={onCreateOpenChange}
        zones={zones}
        carriers={carriers}
        services={services}
      />
      <RateEditDialog
        open={Boolean(editingRate)}
        onOpenChange={(open) => !open && setEditingRate(null)}
        rate={editingRate}
        zones={zones}
        services={services}
      />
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
    </>
  );
}

function InfoBox({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-md bg-muted/40 px-3 py-2">
      <p className="text-[10px] font-semibold uppercase text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-xs font-medium">{value}</p>
    </div>
  );
}
