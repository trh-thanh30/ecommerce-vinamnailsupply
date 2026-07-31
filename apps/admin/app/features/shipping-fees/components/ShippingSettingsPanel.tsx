'use client';

import {
  useDeleteShippingSetting,
  useSetDefaultShippingSetting,
  useShippingSetting,
  useShippingSettings,
} from '@/app/features/shipping-fees/hooks/use-shipping-fees';
import { useToast, type ShippingSetting } from '@repo/shared';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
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
        <div className="block space-y-3 p-4 md:hidden">
          {isLoading ? (
            <div className="text-center text-sm text-muted-foreground py-4">
              Loading shipping settings...
            </div>
          ) : settings.length === 0 ? (
            <div className="text-center text-sm text-muted-foreground py-4">
              No shipping settings found.
            </div>
          ) : (
            settings.map((setting) => (
              <div
                key={setting.id}
                className="overflow-hidden rounded-xl border border-border/70 bg-background shadow-sm"
              >
                <div className="flex flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">
                        {setting.name}
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        <Badge variant={setting.free_shipping_enabled ? 'default' : 'secondary'}>
                          {setting.free_shipping_enabled ? 'Enabled' : 'Disabled'}
                        </Badge>
                        {setting.is_default && <Badge variant="success">Default</Badge>}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-y-2 gap-x-4 border-t border-border/50 pt-3 text-xs">
                    <div>
                      <span className="text-muted-foreground block">Regular Fee</span>
                      <span className="font-medium text-foreground">
                        £{Number(setting.regular_shipping_fee ?? 8).toFixed(2)}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Free From</span>
                      <span className="font-medium text-foreground">
                        £{Number(setting.regular_free_shipping_min_order_value ?? 150).toFixed(2)}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-muted-foreground block">Liquid</span>
                      <span className="font-medium text-foreground">
                        {setting.liquid_shipping_enabled
                          ? `£${Number(setting.liquid_shipping_fee_per_package ?? 8).toFixed(2)} / ${Number(setting.liquid_units_per_package ?? 4)} units`
                          : 'Disabled'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-border/50 px-4 py-3 bg-muted/20">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      {!setting.is_default && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs hover:cursor-pointer"
                          disabled={setDefault.isPending}
                          onClick={() => handleSetDefault(setting)}
                        >
                          <Star className="mr-1.5 h-3.5 w-3.5" />
                          Set default
                        </Button>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs hover:cursor-pointer"
                        title="Edit shipping setting"
                        asChild
                      >
                        <Link href={`/shipping-fees/settings/${setting.id}`}>
                          <Edit className="mr-1.5 h-3.5 w-3.5" />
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
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs text-destructive hover:text-destructive hover:cursor-pointer"
                            disabled={deleteSetting.isPending || settings.length <= 1}
                            title="Delete shipping setting"
                          >
                            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                            Delete
                          </Button>
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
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
