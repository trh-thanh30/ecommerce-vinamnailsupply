'use client';

import {
  useCreateShippingSetting,
  useDeleteShippingSetting,
  useSetDefaultShippingSetting,
  useShippingSetting,
  useShippingSettings,
  useUpdateShippingSetting,
} from '@/app/features/shipping-fees/hooks/use-shipping-fees';
import { useToast, type ShippingSetting } from '@repo/shared';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import { Edit, Loader2, Plus, Save, Star, Trash2, Truck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';

type ShippingSettingDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  setting?: ShippingSetting | null;
};

export function ShippingSettingsSummary() {
  const { data: setting, isLoading } = useShippingSetting();
  const [isFormOpen, setIsFormOpen] = useState(false);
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
          <Button className="w-full sm:w-auto" type="button" onClick={() => setIsFormOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create Shipping Setting
          </Button>
        </div>
      </div>

      <ShippingSettingHistoryTable />
      <ShippingSettingFormDialog open={isFormOpen} onOpenChange={setIsFormOpen} />
    </>
  );
}

function ShippingSettingFormDialog({ open, onOpenChange, setting }: ShippingSettingDialogProps) {
  const createSetting = useCreateShippingSetting();
  const updateSetting = useUpdateShippingSetting();
  const toast = useToast();
  const [name, setName] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [threshold, setThreshold] = useState(150);
  const [regularEnabled, setRegularEnabled] = useState(true);
  const [regularFee, setRegularFee] = useState(8);
  const [regularThreshold, setRegularThreshold] = useState(150);
  const [combineRegularFeeWithMeasured, setCombineRegularFeeWithMeasured] = useState(false);
  const [liquidEnabled, setLiquidEnabled] = useState(true);
  const [liquidFee, setLiquidFee] = useState(8);
  const [liquidUnits, setLiquidUnits] = useState(4);
  const [isDefault, setIsDefault] = useState(false);
  const isEditing = Boolean(setting);
  const isPending = createSetting.isPending || updateSetting.isPending;

  useEffect(() => {
    if (!open) return;
    setName(setting?.name ?? '');
    setEnabled(setting?.free_shipping_enabled ?? true);
    setThreshold(Number(setting?.free_shipping_min_order_value ?? 150));
    setRegularEnabled(setting?.regular_shipping_enabled ?? true);
    setRegularFee(Number(setting?.regular_shipping_fee ?? 8));
    setRegularThreshold(Number(setting?.regular_free_shipping_min_order_value ?? 150));
    setCombineRegularFeeWithMeasured(setting?.combine_regular_fee_with_measured ?? false);
    setLiquidEnabled(setting?.liquid_shipping_enabled ?? true);
    setLiquidFee(Number(setting?.liquid_shipping_fee_per_package ?? 8));
    setLiquidUnits(Number(setting?.liquid_units_per_package ?? 4));
    setIsDefault(setting?.is_default ?? false);
  }, [open, setting]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const payload = {
      name: name.trim(),
      free_shipping_enabled: enabled,
      free_shipping_min_order_value: threshold,
      regular_shipping_enabled: regularEnabled,
      regular_shipping_fee: regularFee,
      regular_free_shipping_min_order_value: regularThreshold,
      combine_regular_fee_with_measured: combineRegularFeeWithMeasured,
      liquid_shipping_enabled: liquidEnabled,
      liquid_shipping_fee_per_package: liquidFee,
      liquid_units_per_package: liquidUnits,
      is_default: isDefault,
    };

    try {
      if (setting) {
        await updateSetting.mutateAsync({ id: setting.id, payload });
        toast.success('Shipping setting updated successfully');
      } else {
        await createSetting.mutateAsync(payload);
        toast.success('Shipping setting created successfully');
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save shipping setting');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-dvh max-h-dvh w-screen max-w-none overflow-hidden rounded-none border-0 px-4 pb-6 pt-5 flex flex-col sm:h-auto sm:max-h-[85vh] sm:w-full sm:max-w-xl sm:rounded-lg sm:border sm:p-6">
        <DialogHeader className="shrink-0">
          <DialogTitle>
            {isEditing ? 'Edit Shipping Setting' : 'Create Shipping Setting'}
          </DialogTitle>
          <DialogDescription>
            Configure regular product shipping, measured shipping behavior, and the active default.
          </DialogDescription>
        </DialogHeader>
        <form
          id="shipping-setting-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto py-4 pr-1 flex flex-col gap-4"
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="shipping-setting-name">Name</Label>
            <Input
              id="shipping-setting-name"
              value={name}
              maxLength={120}
              disabled={isPending}
              onChange={(event) => setName(event.target.value)}
              placeholder="Default shipping policy"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="shipping-setting-threshold">Legacy free shipping threshold</Label>
            <Input
              id="shipping-setting-threshold"
              type="number"
              min={0}
              step="0.01"
              value={threshold}
              disabled={isPending || !enabled}
              onChange={(event) => setThreshold(Number(event.target.value))}
            />
          </div>
          <label className="flex items-center justify-between gap-4 rounded-md border border-border px-3 py-2">
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">Enable rule</span>
              <span className="block text-xs text-muted-foreground">
                Apply free shipping when eligible carts reach the threshold.
              </span>
            </span>
            <input
              type="checkbox"
              className="h-4 w-4 shrink-0 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50"
              checked={enabled}
              disabled={isPending}
              onChange={(event) => setEnabled(event.target.checked)}
            />
          </label>
          <div className="grid grid-cols-1 gap-4 rounded-md border border-border p-3 sm:grid-cols-2">
            <label className="flex items-center justify-between gap-4 sm:col-span-2">
              <span className="min-w-0">
                <span className="block text-sm font-medium text-foreground">
                  Enable regular product shipping
                </span>
                <span className="block text-xs text-muted-foreground">
                  Applies to products that are not liquid, flammable, or big size.
                </span>
              </span>
              <input
                type="checkbox"
                className="h-4 w-4 shrink-0 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50"
                checked={regularEnabled}
                disabled={isPending}
                onChange={(event) => setRegularEnabled(event.target.checked)}
              />
            </label>
            <div className="flex flex-col gap-2">
              <Label htmlFor="regular-shipping-fee">Regular shipping fee</Label>
              <Input
                id="regular-shipping-fee"
                type="number"
                min={0}
                step="0.01"
                value={regularFee}
                disabled={isPending || !regularEnabled}
                onChange={(event) => setRegularFee(Number(event.target.value))}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="regular-free-threshold">Free regular shipping from</Label>
              <Input
                id="regular-free-threshold"
                type="number"
                min={0}
                step="0.01"
                value={regularThreshold}
                disabled={isPending || !regularEnabled}
                onChange={(event) => setRegularThreshold(Number(event.target.value))}
              />
            </div>
            <label className="flex items-center justify-between gap-4 sm:col-span-2">
              <span className="min-w-0">
                <span className="block text-sm font-medium text-foreground">
                  Add regular fee with measured shipping
                </span>
                <span className="block text-xs text-muted-foreground">
                  When enabled, mixed carts can add the regular fee on top of weight-based shipping.
                </span>
              </span>
              <input
                type="checkbox"
                className="h-4 w-4 shrink-0 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50"
                checked={combineRegularFeeWithMeasured}
                disabled={isPending}
                onChange={(event) => setCombineRegularFeeWithMeasured(event.target.checked)}
              />
            </label>
          </div>
          <div className="grid grid-cols-1 gap-4 rounded-md border border-border p-3 sm:grid-cols-2">
            <label className="flex items-center justify-between gap-4 sm:col-span-2">
              <span className="min-w-0">
                <span className="block text-sm font-medium text-foreground">
                  Enable liquid package shipping
                </span>
                <span className="block text-xs text-muted-foreground">
                  Liquid products use package fee instead of weight-based rates.
                </span>
              </span>
              <input
                type="checkbox"
                className="h-4 w-4 shrink-0 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50"
                checked={liquidEnabled}
                disabled={isPending}
                onChange={(event) => setLiquidEnabled(event.target.checked)}
              />
            </label>
            <div className="flex flex-col gap-2">
              <Label htmlFor="liquid-shipping-fee">Liquid fee per package</Label>
              <Input
                id="liquid-shipping-fee"
                type="number"
                min={0}
                step="0.01"
                value={liquidFee}
                disabled={isPending || !liquidEnabled}
                onChange={(event) => setLiquidFee(Number(event.target.value))}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="liquid-units-per-package">Liquid units per package</Label>
              <Input
                id="liquid-units-per-package"
                type="number"
                min={1}
                step="1"
                value={liquidUnits}
                disabled={isPending || !liquidEnabled}
                onChange={(event) => setLiquidUnits(Number(event.target.value))}
              />
            </div>
          </div>
          <label className="flex items-center justify-between gap-4 rounded-md border border-border px-3 py-2">
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">Set as default</span>
              <span className="block text-xs text-muted-foreground">
                Checkout and cart quotes use the default shipping policy.
              </span>
            </span>
            <input
              type="checkbox"
              className="h-4 w-4 shrink-0 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50"
              checked={isDefault}
              disabled={isPending}
              onChange={(event) => setIsDefault(event.target.checked)}
            />
          </label>
        </form>
        <DialogFooter className="mt-4 border-t border-muted pt-4 shrink-0 gap-2 sm:space-x-2">
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            form="shipping-setting-form"
            type="submit"
            disabled={
              isPending ||
              name.trim().length === 0 ||
              threshold < 0 ||
              regularFee < 0 ||
              regularThreshold < 0 ||
              liquidFee < 0 ||
              liquidUnits < 1
            }
          >
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            {isEditing ? 'Save Changes' : 'Create'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ShippingSettingHistoryTable() {
  const { data, isLoading } = useShippingSettings();
  const settings = Array.isArray(data) ? data : [];
  const setDefault = useSetDefaultShippingSetting();
  const deleteSetting = useDeleteShippingSetting();
  const toast = useToast();
  const [editingSetting, setEditingSetting] = useState<ShippingSetting | null>(null);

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
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs hover:cursor-pointer"
                        onClick={() => setEditingSetting(setting)}
                        title="Edit shipping setting"
                      >
                        <Edit className="mr-1.5 h-3.5 w-3.5" />
                        Edit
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
                          type="button"
                          size="icon-sm"
                          variant="outline"
                          onClick={() => setEditingSetting(setting)}
                          title="Edit shipping setting"
                        >
                          <Edit className="h-4 w-4" />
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

      <ShippingSettingFormDialog
        open={Boolean(editingSetting)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setEditingSetting(null);
        }}
        setting={editingSetting}
      />
    </>
  );
}
