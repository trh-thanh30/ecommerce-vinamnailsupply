import type {
  OfflineCustomerErrors,
  OfflineCustomerState,
} from '@/app/features/orders/admin-editor/model/types';
import { Button } from '@repo/ui/button';
import { Plus } from 'lucide-react';
import { CustomerInfoDialogForm } from './CustomerInfoDialogForm';

export function QuickCreateCustomerDialog({
  open,
  addressRequired,
  value,
  errors,
  onOpenChange,
  onChange,
  onSubmit,
}: {
  open: boolean;
  addressRequired: boolean;
  value: OfflineCustomerState;
  errors?: OfflineCustomerErrors;
  onOpenChange: (open: boolean) => void;
  onChange: (value: OfflineCustomerState) => void;
  onSubmit: () => void;
}) {
  return (
    <CustomerInfoDialogForm
      open={open}
      addressRequired={addressRequired}
      title="Quick Create Customer"
      submitLabel="Create Customer"
      trigger={
        <Button type="button" variant="outline" className="w-full gap-2">
          <Plus className="h-4 w-4" />
          Quick Create Customer
        </Button>
      }
      value={value}
      errors={errors}
      onOpenChange={onOpenChange}
      onChange={onChange}
      onSubmit={onSubmit}
    />
  );
}
