'use client';

import {
  useDeleteShippingSetting,
  useSetDefaultShippingSetting,
  useShippingSetting,
  useShippingSettings,
} from '@/app/features/shipping-fees/hooks/use-shipping-fees';
import { formatCurrency, useToast, type ShippingSetting } from '@repo/shared';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { cn } from '@repo/ui/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import { Edit, Plus, Star, Trash2, Truck } from 'lucide-react';
import Link from 'next/link';

export function ShippingSettingsSummary() {
  const { data: setting, isLoading } = useShippingSetting();
  const isEnabled = setting?.free_shipping_enabled ?? true;
  const regularEnabled = setting?.regular_shipping_enabled ?? true;
  const regularFee = Number(setting?.regular_shipping_fee ?? 8);
  const regularThreshold = Number(setting?.regular_free_shipping_min_order_value ?? 150);
  const liquidEnabled = setting?.liquid_shipping_enabled ?? true;
  const liquidFee = Number(setting?.liquid_shipping_fee_per_package ?? 8);
  const liquidUnits = Number(setting?.liquid_units_per_package ?? 4);

  return (
    <>
      <div className="flex flex-col gap-3 rounded-md border border-border bg-card px-4 py-3 text-card-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Truck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold">Shipping Policy</p>
              <Badge variant={isEnabled ? 'default' : 'secondary'}>
                {isEnabled ? 'Enabled' : 'Disabled'}
              </Badge>
              {setting?.name && (
                <span className="text-xs font-medium text-muted-foreground">{setting.name}</span>
              )}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {isLoading
                ? 'Loading shipping settings...'
                : regularEnabled
                  ? `Regular products ship for £${regularFee.toFixed(2)} and become free from £${regularThreshold.toFixed(2)}. Liquid ${liquidEnabled ? `ships for £${liquidFee.toFixed(2)} per ${liquidUnits} units.` : 'shipping is disabled.'}`
                  : isEnabled
                    ? 'Regular flat shipping is disabled. Order-value free shipping remains enabled.'
                    : 'Regular flat shipping and order-value free shipping are disabled.'}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button className="w-full sm:w-auto" asChild>
            <Link href="/shipping-fees/settings/new">
              <Plus className="mr-2 h-4 w-4" />
              Create Shipping Setting
            </Link>
          </Button>
        </div>
      </div>

      <ShippingSettingHistoryTable />
    </>
  );
}

function ShippingSettingHistoryTable() {
  const { data, isLoading } = useShippingSettings();
  const settings = Array.isArray(data) ? data : [];
  const setDefault = useSetDefaultShippingSetting();
  const deleteSetting = useDeleteShippingSetting();
  const toast = useToast();

  const handleSetDefault = async (setting: ShippingSetting) => {
    try {
      await setDefault.mutateAsync(setting.id);
      toast.success('Default shipping setting updated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to set default setting');
    }
  };

  const handleDelete = async (setting: ShippingSetting) => {
    try {
      await deleteSetting.mutateAsync(setting.id);
      toast.success('Shipping setting deleted');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete setting');
    }
  };

  return (
    <>
      <div className="rounded-md border border-border bg-card text-card-foreground">
        <div className="border-b border-border px-4 py-3">
          <p className="text-sm font-semibold">Shipping Settings History</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Review, edit, delete, or choose the default shipping policy.
          </p>
        </div>
        {/* Mobile card view */}
        <div className="space-y-3 p-3 md:hidden">
          {isLoading ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              Loading shipping settings...
            </p>
          ) : settings.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No shipping settings found.
            </p>
          ) : (
            settings.map((setting) => (
              <article
                key={setting.id}
                className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background"
              >
                <dl className="space-y-3 p-3">
                  <div className="min-w-0 space-y-1">
                    <dt className="text-xs text-muted-foreground">Policy name</dt>
                    <dd className="text-sm font-semibold leading-5 [overflow-wrap:anywhere]">
                      {setting.name}
                    </dd>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="min-w-0 space-y-1">
                      <dt className="text-xs text-muted-foreground">Regular fee</dt>
                      <dd className="text-sm font-semibold tabular-nums [overflow-wrap:anywhere]">
                        {formatCurrency(setting.regular_shipping_fee ?? 8)}
                      </dd>
                    </div>
                    <div className="min-w-0 space-y-1">
                      <dt className="text-xs text-muted-foreground">Free from</dt>
                      <dd className="text-sm font-semibold tabular-nums [overflow-wrap:anywhere]">
                        {formatCurrency(setting.regular_free_shipping_min_order_value ?? 150)}
                      </dd>
                    </div>
                  </div>
                  <div className="min-w-0 space-y-1">
                    <dt className="text-xs text-muted-foreground">Liquid</dt>
                    <dd className="text-xs font-medium leading-5 [overflow-wrap:anywhere]">
                      {setting.liquid_shipping_enabled
                        ? `${formatCurrency(setting.liquid_shipping_fee_per_package ?? 8)} / ${Number(setting.liquid_units_per_package ?? 4)} units`
                        : 'Disabled'}
                    </dd>
                  </div>
                </dl>
                <div className="flex flex-wrap items-center gap-1 border-t border-border/70 px-3 py-2">
                  <div className="mr-auto flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'h-1.5 w-1.5 shrink-0 rounded-full',
                          setting.free_shipping_enabled ? 'bg-emerald-500' : 'bg-amber-500',
                        )}
                      />
                      {setting.free_shipping_enabled ? 'Enabled' : 'Disabled'}
                    </span>
                    {setting.is_default && (
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3" aria-hidden="true" />
                        Default
                      </span>
                    )}
                  </div>
                  {!setting.is_default && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-10 w-10 shrink-0"
                      title="Set default"
                      aria-label={`Set ${setting.name} as default`}
                      disabled={setDefault.isPending}
                      onClick={() => handleSetDefault(setting)}
                    >
                      <Star className="h-4 w-4" />
                    </Button>
                  )}
                  <Button asChild variant="ghost" size="sm" className="h-10 shrink-0 gap-1.5 px-2">
                    <Link href={`/shipping-fees/settings/${setting.id}`}>
                      <Edit className="h-4 w-4" />
                      Edit
                    </Link>
                  </Button>
                  <ConfirmDialog
                    title="Delete shipping setting?"
                    description="This removes the setting from history. If it is the default, another setting will become default."
                    confirmText="Delete"
                    variant="destructive"
                    onConfirm={() => handleDelete(setting)}
                    trigger={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 shrink-0 text-destructive hover:bg-destructive/10"
                        disabled={deleteSetting.isPending || settings.length <= 1}
                        title="Delete shipping setting"
                        aria-label={`Delete ${setting.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    }
                  />
                </div>
              </article>
            ))
          )}
        </div>

        {/* Desktop table view */}
        <div className="hidden md:block overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Regular Fee</TableHead>
                <TableHead>Free From</TableHead>
                <TableHead>Liquid</TableHead>
                <TableHead>Default</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    Loading shipping settings...
                  </TableCell>
                </TableRow>
              ) : settings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    No shipping settings found.
                  </TableCell>
                </TableRow>
              ) : (
                settings.map((setting) => (
                  <TableRow key={setting.id}>
                    <TableCell className="font-medium">{setting.name}</TableCell>
                    <TableCell>
                      <Badge variant={setting.free_shipping_enabled ? 'default' : 'secondary'}>
                        {setting.free_shipping_enabled ? 'Enabled' : 'Disabled'}
                      </Badge>
                    </TableCell>
                    <TableCell>£{Number(setting.regular_shipping_fee ?? 8).toFixed(2)}</TableCell>
                    <TableCell>
                      £{Number(setting.regular_free_shipping_min_order_value ?? 150).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      {setting.liquid_shipping_enabled
                        ? `£${Number(setting.liquid_shipping_fee_per_package ?? 8).toFixed(2)} / ${Number(setting.liquid_units_per_package ?? 4)} units`
                        : 'Disabled'}
                    </TableCell>
                    <TableCell>
                      {setting.is_default ? (
                        <Badge variant="success">Default</Badge>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={setDefault.isPending}
                          onClick={() => handleSetDefault(setting)}
                        >
                          <Star className="mr-2 h-3.5 w-3.5" />
                          Set default
                        </Button>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button
                          size="icon-sm"
                          variant="outline"
                          title="Edit shipping setting"
                          asChild
                        >
                          <Link href={`/shipping-fees/settings/${setting.id}`}>
                            <Edit className="h-4 w-4" />
                          </Link>
                        </Button>
                        <ConfirmDialog
                          title="Delete shipping setting?"
                          description="This removes the setting from history. If it is the default, another setting will become default."
                          confirmText="Delete"
                          variant="destructive"
                          onConfirm={() => handleDelete(setting)}
                          trigger={
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="outline"
                              disabled={deleteSetting.isPending || settings.length <= 1}
                              title="Delete shipping setting"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          }
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  );
}
