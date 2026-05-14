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
  const [isListOpen, setIsListOpen] = useState(false);
  const isEnabled = setting?.free_shipping_enabled ?? true;
  const threshold = Number(setting?.free_shipping_min_order_value ?? 50);

  return (
    <>
      <div className="flex flex-col gap-3 rounded-md border border-border bg-card px-4 py-3 text-card-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Truck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold">Free Shipping</p>
              <Badge variant={isEnabled ? 'default' : 'secondary'}>
                {isEnabled ? 'Enabled' : 'Disabled'}
              </Badge>
              {setting?.name && (
                <span className="text-xs font-medium text-muted-foreground">{setting.name}</span>
              )}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {isLoading
                ? 'Loading free shipping settings...'
                : isEnabled
                  ? `Orders unlock free shipping at £${threshold.toFixed(2)}, except products marked No free shipping.`
                  : 'Order-value free shipping is currently disabled.'}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            type="button"
            onClick={() => setIsListOpen(true)}
          >
            View All History
          </Button>
          <Button className="w-full sm:w-auto" type="button" onClick={() => setIsFormOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create Free Shipping
          </Button>
        </div>
      </div>

      <ShippingSettingFormDialog open={isFormOpen} onOpenChange={setIsFormOpen} />
      <ShippingSettingListDialog open={isListOpen} onOpenChange={setIsListOpen} />
    </>
  );
}

function ShippingSettingFormDialog({ open, onOpenChange, setting }: ShippingSettingDialogProps) {
  const createSetting = useCreateShippingSetting();
  const updateSetting = useUpdateShippingSetting();
  const toast = useToast();
  const [name, setName] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [threshold, setThreshold] = useState(50);
  const [isDefault, setIsDefault] = useState(false);
  const isEditing = Boolean(setting);
  const isPending = createSetting.isPending || updateSetting.isPending;

  useEffect(() => {
    if (!open) return;
    setName(setting?.name ?? '');
    setEnabled(setting?.free_shipping_enabled ?? true);
    setThreshold(Number(setting?.free_shipping_min_order_value ?? 50));
    setIsDefault(setting?.is_default ?? false);
  }, [open, setting]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const payload = {
      name: name.trim(),
      free_shipping_enabled: enabled,
      free_shipping_min_order_value: threshold,
      is_default: isDefault,
    };

    try {
      if (setting) {
        await updateSetting.mutateAsync({ id: setting.id, payload });
        toast.success('Free shipping setting updated successfully');
      } else {
        await createSetting.mutateAsync(payload);
        toast.success('Free shipping setting created successfully');
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save free shipping setting');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Free Shipping' : 'Create Free Shipping'}</DialogTitle>
          <DialogDescription>
            Configure an order value free shipping rule and optionally make it the active default.
          </DialogDescription>
        </DialogHeader>
        <form id="shipping-setting-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="shipping-setting-name">Name</Label>
            <Input
              id="shipping-setting-name"
              value={name}
              maxLength={120}
              disabled={isPending}
              onChange={(event) => setName(event.target.value)}
              placeholder="Default free shipping"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="shipping-setting-threshold">Minimum order value</Label>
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
          <label className="flex items-center justify-between gap-4 rounded-md border border-border px-3 py-2">
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">Set as default</span>
              <span className="block text-xs text-muted-foreground">
                Checkout and cart quotes use the default free shipping rule.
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
        <DialogFooter>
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
            disabled={isPending || name.trim().length === 0 || threshold < 0}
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

function ShippingSettingListDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data, isLoading } = useShippingSettings(open);
  const settings = Array.isArray(data) ? data : [];
  const setDefault = useSetDefaultShippingSetting();
  const deleteSetting = useDeleteShippingSetting();
  const toast = useToast();
  const [editingSetting, setEditingSetting] = useState<ShippingSetting | null>(null);

  const handleSetDefault = async (setting: ShippingSetting) => {
    try {
      await setDefault.mutateAsync(setting.id);
      toast.success('Default free shipping setting updated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to set default setting');
    }
  };

  const handleDelete = async (setting: ShippingSetting) => {
    try {
      await deleteSetting.mutateAsync(setting.id);
      toast.success('Free shipping setting deleted');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete setting');
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Free Shipping History</DialogTitle>
            <DialogDescription>
              Review, edit, delete, or choose the default free shipping rule.
            </DialogDescription>
          </DialogHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Threshold</TableHead>
                <TableHead>Default</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    Loading free shipping settings...
                  </TableCell>
                </TableRow>
              ) : settings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No free shipping settings found.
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
                    <TableCell>
                      £{Number(setting.free_shipping_min_order_value).toFixed(2)}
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
                          title="Edit free shipping setting"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <ConfirmDialog
                          title="Delete free shipping setting?"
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
                              title="Delete free shipping setting"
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
        </DialogContent>
      </Dialog>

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
