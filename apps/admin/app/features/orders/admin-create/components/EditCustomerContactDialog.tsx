'use client';

import { customerApi } from '@/app/features/customers/api/customer.api';
import { useUpdateCustomerInfo } from '@/app/features/customers/hooks/use-customers';
import type { AdminOrderCreateFormController } from '@/app/features/orders/admin-create/use-admin-order-create-form';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Checkbox } from '@repo/ui/checkbox';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@repo/ui/dialog';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Field } from './form-controls';

type ContactDraft = {
  full_name: string;
  email: string;
  phone: string;
  update_profile: boolean;
};

const emptyContact: ContactDraft = {
  full_name: '',
  email: '',
  phone: '',
  update_profile: false,
};

export function EditCustomerContactDialog({
  controller,
  open,
  onOpenChange,
}: {
  controller: AdminOrderCreateFormController;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const toast = useToast();
  const { form, setFormValue } = controller;
  const customerId = form.customer_id;
  const updateCustomer = useUpdateCustomerInfo(customerId);
  const [draft, setDraft] = useState<ContactDraft>(emptyContact);
  const {
    data: customer,
    isFetching: isCustomerFetching,
    refetch: refetchCustomer,
  } = useQuery({
    queryKey: ['admin-order-create', 'customer-contact', customerId],
    queryFn: () => customerApi.getById(customerId),
    enabled: false,
    staleTime: 0,
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    setDraft({
      full_name: form.receiver_name,
      email: form.email,
      phone: form.receiver_phone,
      update_profile: false,
    });

    if (customerId) {
      void refetchCustomer();
    }
  }, [customerId, form.email, form.receiver_name, form.receiver_phone, open, refetchCustomer]);

  useEffect(() => {
    if (!open || !customer) {
      return;
    }

    setDraft({
      full_name: customer.user?.full_name || customer.username || form.receiver_name,
      email: customer.email || customer.user?.email || form.email,
      phone: customer.phone || customer.user?.phone || form.receiver_phone,
      update_profile: false,
    });
  }, [customer, form.email, form.receiver_name, form.receiver_phone, open]);

  const save = async () => {
    if (!customerId) {
      return;
    }

    try {
      let name = draft.full_name.trim();
      let email = draft.email.trim();
      let phone = draft.phone.trim();

      if (draft.update_profile) {
        const updated = await updateCustomer.mutateAsync({
          full_name: name,
          email: email,
          phone: phone,
        });
        name = updated.user?.full_name || updated.username || name;
        email = updated.email || email;
        phone = updated.phone || phone;
      }

      setFormValue('receiver_name', name);
      setFormValue('email', email);
      setFormValue('receiver_phone', phone);
      toast.success(
        draft.update_profile
          ? 'Customer profile and contact updated'
          : 'Customer contact updated locally',
      );
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update customer contact');
    }
  };

  const isLoading = isCustomerFetching || (draft.update_profile && updateCustomer.isPending);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit contact information</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field
              label="Customer name"
              value={draft.full_name}
              placeholder="Enter customer name"
              onChange={(value) => setDraft((current) => ({ ...current, full_name: value }))}
            />
          </div>
          <Field
            label="Email"
            value={draft.email}
            placeholder="customer@example.com"
            onChange={(value) => setDraft((current) => ({ ...current, email: value }))}
          />
          <Field
            label="Phone"
            value={draft.phone}
            placeholder="Customer phone number"
            onChange={(value) => setDraft((current) => ({ ...current, phone: value }))}
          />
          <label className="flex items-center gap-2 sm:col-span-2 mt-2">
            <Checkbox
              checked={draft.update_profile}
              onCheckedChange={(value) =>
                setDraft((current) => ({ ...current, update_profile: Boolean(value) }))
              }
            />
            <span className="text-sm">
              Update the customer profile with this contact information
            </span>
          </label>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={save} disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Save contact
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
