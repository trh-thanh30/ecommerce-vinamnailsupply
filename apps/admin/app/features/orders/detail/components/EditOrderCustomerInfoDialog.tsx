import { CustomerInfoDialogForm } from '@/app/features/orders/admin-editor/components/CustomerInfoDialogForm';
import type {
  OfflineCustomerErrors,
  OfflineCustomerState,
} from '@/app/features/orders/admin-editor/model/types';
import { useUpdateOrderCustomerInfo } from '@/app/features/orders/hooks/useOrders';
import { useToast, type Order } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Pencil } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

function parseOrderShippingAddress(shippingAddress?: string | null) {
  const parts = (shippingAddress || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length >= 4) {
    return {
      address: parts.slice(0, -3).join(', '),
      city: parts[parts.length - 3] || '',
      state: parts[parts.length - 2] || '',
      country: parts[parts.length - 1] || 'United Kingdom',
    };
  }

  if (parts.length === 3) {
    return {
      address: parts[0] || '',
      city: parts[1] || '',
      state: '',
      country: parts[2] || 'United Kingdom',
    };
  }

  if (parts.length === 2) {
    return {
      address: parts[0] || '',
      city: parts[1] || '',
      state: '',
      country: 'United Kingdom',
    };
  }

  return {
    address: parts[0] || '',
    city: '',
    state: '',
    country: 'United Kingdom',
  };
}

function buildInitialState(order: Order): OfflineCustomerState {
  const parsedAddress = parseOrderShippingAddress(order.shipping_address);

  return {
    full_name: order.receiver_name || '',
    email: order.email || order.customer?.user?.email || '',
    phone: order.receiver_phone || '',
    address: parsedAddress.address,
    address_line2: '',
    city: parsedAddress.city,
    state: parsedAddress.state,
    country: parsedAddress.country,
    postcode: order.zip_code || '',
    shipping_address: order.shipping_address || '',
    customer_tier: 'MEMBER',
  };
}

function formatAddress(value: OfflineCustomerState) {
  return [value.address, value.address_line2, value.city, value.state, value.country]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');
}

function validateOrderCustomerInfo(value: OfflineCustomerState, addressRequired: boolean) {
  const errors: OfflineCustomerErrors = {};

  if (addressRequired && !value.full_name.trim()) {
    errors.full_name = 'Customer name is required';
  }

  if (value.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email.trim())) {
    errors.email = 'Enter a valid email address';
  }

  if (value.phone.trim() && value.phone.trim().length < 7) {
    errors.phone = 'Phone is too short';
  }

  if (addressRequired) {
    if (!formatAddress(value)) {
      errors.address = 'Billing address is required before shipping';
    }
    if (!value.postcode.trim()) {
      errors.postcode = 'Postcode is required before shipping';
    } else if (value.postcode.trim().length < 3) {
      errors.postcode = 'Postcode is too short';
    }
  }

  return errors;
}

export function EditOrderCustomerInfoDialog({ order }: { order: Order }) {
  const toast = useToast();
  const updateCustomerInfo = useUpdateOrderCustomerInfo();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<OfflineCustomerState>(() => buildInitialState(order));
  const [note, setNote] = useState(order.note || '');
  const [noteError, setNoteError] = useState<string>();
  const [errors, setErrors] = useState<OfflineCustomerErrors>({});
  const addressRequired = order.fulfillment_method !== 'PICKUP';
  const canEdit =
    !['CANCELLED', 'DELIVERED'].includes(order.status) && order.refund_status !== 'REFUNDED';
  const description = useMemo(
    () =>
      addressRequired
        ? 'Only updates this order. Customer profile will not be changed. Name, billing address, and postcode are required before shipping. Phone is optional.'
        : 'Only updates this order. Customer profile will not be changed.',
    [addressRequired],
  );

  useEffect(() => {
    if (open) {
      setValue(buildInitialState(order));
      setNote(order.note || '');
      setNoteError(undefined);
      setErrors({});
    }
  }, [open, order]);

  const handleSubmit = async () => {
    const nextErrors = validateOrderCustomerInfo(value, addressRequired);
    const nextNoteError = note.trim().length > 2000 ? 'Note is too long' : undefined;
    setErrors(nextErrors);
    setNoteError(nextNoteError);

    if (Object.keys(nextErrors).length || nextNoteError) {
      toast.error(
        Object.values(nextErrors)[0] || nextNoteError || 'Please check the highlighted fields',
      );
      return;
    }

    const shippingAddress = formatAddress(value);

    try {
      await updateCustomerInfo.mutateAsync({
        order_code: order.order_code,
        payload: {
          receiver_name: value.full_name.trim() || null,
          email: value.email.trim() || null,
          receiver_phone: value.phone.trim() || null,
          shipping_address: addressRequired ? shippingAddress || null : null,
          zip_code: addressRequired ? value.postcode.trim() || null : null,
          note: note.trim() || null,
        },
      });
      setOpen(false);
      toast.success('Order customer info updated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update customer info');
    }
  };

  return (
    <CustomerInfoDialogForm
      open={open}
      addressRequired={addressRequired}
      title="Edit order customer info"
      description={description}
      submitLabel="Save changes"
      showCustomerTier={false}
      isSubmitting={updateCustomerInfo.isPending}
      trigger={
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-8 w-8 rounded-full cursor-pointer"
          disabled={!canEdit}
          title={canEdit ? 'Edit order customer info' : 'This order can no longer be edited'}
        >
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      }
      value={value}
      errors={errors}
      addressSectionTitle="Billing Address"
      detailsLabel="Note"
      detailsPlaceholder="Add a note for this order"
      detailsValue={note}
      detailsError={noteError}
      autoFillDetailsFromAddress={false}
      onOpenChange={setOpen}
      onChange={(nextValue) => {
        setValue(nextValue);
        setErrors({});
      }}
      onDetailsChange={(nextNote) => {
        setNote(nextNote);
        setNoteError(undefined);
      }}
      onSubmit={handleSubmit}
    />
  );
}
