import type { OfflineCustomerState } from '@/app/features/orders/admin-create/types';
import { Button } from '@repo/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@repo/ui/dialog';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Plus } from 'lucide-react';
import { Field } from './form-controls';

export function QuickCreateCustomerDialog({
  open,
  value,
  onOpenChange,
  onChange,
  onSubmit,
}: {
  open: boolean;
  value: OfflineCustomerState;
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
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Quick Create Customer</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label="Full name *"
            value={value.full_name}
            placeholder="Jane Doe"
            onChange={(v) => setValue('full_name', v)}
          />
          <Field
            label="Email *"
            value={value.email}
            placeholder="jane@example.com"
            onChange={(v) => setValue('email', v)}
          />
          <Field
            label="Phone *"
            value={value.phone}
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
            placeholder="1 Test Street"
            onChange={(v) => setValue('address', v)}
          />
          <Field
            label="Address line 2"
            value={value.address_line2}
            placeholder="Apartment, suite, area"
            onChange={(v) => setValue('address_line2', v)}
          />
          <Field
            label="City *"
            value={value.city}
            placeholder="London"
            onChange={(v) => setValue('city', v)}
          />
          <Field
            label="Postcode *"
            value={value.postcode}
            placeholder="SW1A 1AA"
            onChange={(v) => setValue('postcode', v)}
          />
          <Field
            label="State"
            value={value.state}
            placeholder="England"
            onChange={(v) => setValue('state', v)}
          />
          <Field
            label="Country *"
            value={value.country}
            placeholder="United Kingdom"
            onChange={(v) => setValue('country', v)}
          />
          <div className="md:col-span-2">
            <Field
              label="Shipping details"
              value={value.shipping_address}
              placeholder="Full delivery address or delivery instructions"
              onChange={(v) => setValue('shipping_address', v)}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={onSubmit}>
            Create Customer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
