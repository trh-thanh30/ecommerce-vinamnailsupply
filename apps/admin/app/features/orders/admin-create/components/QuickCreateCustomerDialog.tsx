import type {
  OfflineCustomerErrors,
  OfflineCustomerState,
} from '@/app/features/orders/admin-create/types';
import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@repo/ui/dialog';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Textarea } from '@repo/ui/textarea';
import { Plus } from 'lucide-react';
import { ErrorText, Field } from './form-controls';

export function QuickCreateCustomerDialog({
  open,
  value,
  errors,
  onOpenChange,
  onChange,
  onSubmit,
}: {
  open: boolean;
  value: OfflineCustomerState;
  errors?: OfflineCustomerErrors;
  onOpenChange: (open: boolean) => void;
  onChange: (value: OfflineCustomerState) => void;
  onSubmit: () => void;
}) {
  const setValue = <Key extends keyof OfflineCustomerState>(
    key: Key,
    nextValue: OfflineCustomerState[Key],
  ) => onChange({ ...value, [key]: nextValue });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="w-full gap-2">
          <Plus className="h-4 w-4" />
          Quick Create Customer
        </Button>
      </DialogTrigger>
      <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-2xl sm:rounded-lg sm:border">
        <DialogHeader className="shrink-0 border-b bg-muted/20 px-4 pb-3 pr-12 pt-5 text-left sm:px-6">
          <DialogTitle className="text-base font-semibold leading-6">
            Quick Create Customer
          </DialogTitle>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Field
              label="Full name *"
              value={value.full_name}
              error={errors?.full_name}
              placeholder="Jane Doe"
              onChange={(v) => setValue('full_name', v)}
            />
            <Field
              label="Email *"
              value={value.email}
              error={errors?.email}
              placeholder="jane@example.com"
              onChange={(v) => setValue('email', v)}
            />
            <Field
              label="Phone *"
              value={value.phone}
              error={errors?.phone}
              placeholder="+44 7000 000000"
              onChange={(v) => setValue('phone', v)}
            />
            <div>
              <Label>Customer tier</Label>
              <Select
                value={value.customer_tier}
                onValueChange={(v) => setValue('customer_tier', v as 'MEMBER' | 'WHOLESALE')}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MEMBER">Member</SelectItem>
                  <SelectItem value="WHOLESALE">Wholesale</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Field
              label="Address line 1 *"
              value={value.address}
              error={errors?.address}
              placeholder="1 Test Street"
              onChange={(v) => setValue('address', v)}
            />
            <Field
              label="Address line 2"
              value={value.address_line2}
              error={errors?.address_line2}
              placeholder="Apartment, suite, area"
              onChange={(v) => setValue('address_line2', v)}
            />
            <Field
              label="City *"
              value={value.city}
              error={errors?.city}
              placeholder="London"
              onChange={(v) => setValue('city', v)}
            />
            <Field
              label="Postcode *"
              value={value.postcode}
              error={errors?.postcode}
              placeholder="SW1A 1AA"
              onChange={(v) => setValue('postcode', v)}
            />
            <Field
              label="State"
              value={value.state}
              error={errors?.state}
              placeholder="England"
              onChange={(v) => setValue('state', v)}
            />
            <Field
              label="Country *"
              value={value.country}
              error={errors?.country}
              placeholder="United Kingdom"
              onChange={(v) => setValue('country', v)}
            />
            <div className="md:col-span-2">
              <Label>Shipping details</Label>
              <Textarea
                className="mt-1 min-h-20 resize-y"
                value={value.shipping_address}
                placeholder="Full delivery address or delivery instructions"
                onChange={(event) => setValue('shipping_address', event.target.value)}
              />
              <ErrorText message={errors?.shipping_address} />
            </div>
          </div>
        </div>

        <DialogFooter className="shrink-0 gap-2 border-t px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pb-4 sm:space-x-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={onSubmit}>
            Create Customer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
