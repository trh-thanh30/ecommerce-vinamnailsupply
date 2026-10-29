'use client';

import { customerApi } from '@/app/features/customers/api/customer.api';
import { useUpdateCustomerInfo } from '@/app/features/customers/hooks/use-customers';
import { editCustomerContactSchema } from '@/app/features/orders/admin-editor/model/schema';
import type { AdminOrderEditorController } from '@/app/features/orders/admin-editor/model/controller';
import { mapValidationErrors } from '@/app/features/orders/admin-editor/utils/utils';
import type { AdminOrderCustomerSuggestion } from '@/app/features/orders/api/order.api';
import { orderApi } from '@/app/features/orders/api/order.api';
import { useToast } from '@repo/shared';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@repo/ui/alert-dialog';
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

type ContactErrors = Partial<Record<keyof ContactDraft, string>>;

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function normalizePhone(value: string) {
  return value.replace(/[^\d+]/g, '');
}

function isSameIdentity(
  candidate: AdminOrderCustomerSuggestion,
  draft: { email?: string; phone?: string },
) {
  const email = draft.email ? normalizeEmail(draft.email) : '';
  const phone = draft.phone ? normalizePhone(draft.phone) : '';

  return (
    (email && normalizeEmail(candidate.email) === email) ||
    (phone && normalizePhone(candidate.phone || '') === phone)
  );
}

export function EditCustomerContactDialog({
  controller,
  open,
  onOpenChange,
}: {
  controller: AdminOrderEditorController;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const toast = useToast();
  const { form, setFormValue, applyCustomer } = controller;
  const canUpdateCustomerProfile = controller.mode === 'create';
  const customerId = form.customer_id;
  const updateCustomer = useUpdateCustomerInfo(customerId);
  const [draft, setDraft] = useState<ContactDraft>(emptyContact);
  const [contactErrors, setContactErrors] = useState<ContactErrors>({});
  const [matchedCustomer, setMatchedCustomer] = useState<AdminOrderCustomerSuggestion | null>(null);
  const [pendingLocalContact, setPendingLocalContact] = useState<
    import('zod').infer<typeof editCustomerContactSchema> | null
  >(null);
  const [isCheckingConflict, setIsCheckingConflict] = useState(false);
  const {
    data: customer,
    isFetching: isCustomerFetching,
    refetch: refetchCustomer,
  } = useQuery({
    queryKey: ['admin-order-editor', 'customer-contact', customerId],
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
    setContactErrors({});
    setMatchedCustomer(null);
    setPendingLocalContact(null);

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
    setContactErrors({});
  }, [customer, form.email, form.receiver_name, form.receiver_phone, open]);

  const applyLocalContact = (contact: import('zod').infer<typeof editCustomerContactSchema>) => {
    setFormValue('receiver_name', contact.full_name);
    setFormValue('email', contact.email || '');
    setFormValue('receiver_phone', contact.phone || '');
    toast.success('Customer contact updated locally');
    setMatchedCustomer(null);
    setPendingLocalContact(null);
    onOpenChange(false);
  };

  const findIdentityConflict = async (contact: { email?: string; phone?: string }) => {
    const [emailMatches, phoneMatches] = await Promise.all([
      contact.email ? orderApi.suggestCustomers(contact.email) : Promise.resolve([]),
      contact.phone ? orderApi.suggestCustomers(contact.phone) : Promise.resolve([]),
    ]);

    return [...emailMatches, ...phoneMatches].find(
      (candidate, index, candidates) =>
        candidate.id !== customerId &&
        candidates.findIndex((item) => item.id === candidate.id) === index &&
        isSameIdentity(candidate, contact),
    );
  };

  const save = async () => {
    if (!customerId) return;

    const parsed = editCustomerContactSchema.safeParse(draft);

    if (!parsed.success) {
      setContactErrors(mapValidationErrors(parsed.error.issues) as ContactErrors);
      toast.error('Please fix the highlighted contact fields');
      return;
    }

    const contact = parsed.data;

    try {
      if (canUpdateCustomerProfile && contact.update_profile) {
        const updated = await updateCustomer.mutateAsync({
          full_name: contact.full_name,
          email: contact.email,
          phone: contact.phone,
        });

        setFormValue(
          'receiver_name',
          updated.user?.full_name || updated.username || contact.full_name,
        );
        setFormValue('email', updated.email || contact.email || '');
        setFormValue('receiver_phone', updated.phone || contact.phone || '');
        toast.success('Customer profile and contact updated');
        onOpenChange(false);
        return;
      }

      setIsCheckingConflict(true);
      const conflict = await findIdentityConflict(contact);

      if (conflict) {
        setMatchedCustomer(conflict);
        setPendingLocalContact(contact);
        return;
      }

      applyLocalContact(contact);
    } catch (error) {
      if (error instanceof Error && error.message.includes('already exists')) {
        setContactErrors({
          email: 'Email or phone already exists',
          phone: 'Email or phone already exists',
        });
      }
      toast.error(error instanceof Error ? error.message : 'Failed to update customer contact');
    } finally {
      setIsCheckingConflict(false);
    }
  };

  const setContactValue = <Key extends keyof ContactDraft>(key: Key, value: ContactDraft[Key]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setContactErrors((current) => ({ ...current, [key]: undefined }));
    setMatchedCustomer(null);
    setPendingLocalContact(null);
  };

  const switchToMatchedCustomer = () => {
    if (!matchedCustomer) return;

    applyCustomer(matchedCustomer);
    setMatchedCustomer(null);
    setPendingLocalContact(null);
    toast.success('Matched customer selected');
    onOpenChange(false);
  };

  const isLoading =
    isCustomerFetching || isCheckingConflict || (draft.update_profile && updateCustomer.isPending);

  return (
    <>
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
                error={contactErrors.full_name}
                placeholder="Enter customer name"
                onChange={(value) => setContactValue('full_name', value)}
              />
            </div>
            <Field
              label="Email"
              value={draft.email}
              error={contactErrors.email}
              placeholder="customer@example.com"
              onChange={(value) => setContactValue('email', value)}
            />
            <Field
              label="Phone"
              value={draft.phone}
              error={contactErrors.phone}
              placeholder="Customer phone number"
              onChange={(value) => setContactValue('phone', value)}
            />
            {canUpdateCustomerProfile ? (
              <label className="mt-2 flex items-center gap-2 sm:col-span-2">
                <Checkbox
                  checked={draft.update_profile}
                  onCheckedChange={(value) => setContactValue('update_profile', Boolean(value))}
                />
                <span className="text-sm">
                  Update the customer profile with this contact information
                </span>
              </label>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground sm:col-span-2">
                This changes the order snapshot only. The customer profile remains unchanged.
              </p>
            )}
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

      <AlertDialog open={Boolean(matchedCustomer)} onOpenChange={() => setMatchedCustomer(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Contact matches another customer</AlertDialogTitle>
            <AlertDialogDescription>
              This email or phone matches {matchedCustomer?.name}. Use it only for this order, or
              switch the order to that customer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="rounded-md border bg-surface-subtle p-3 text-sm">
            <p className="font-medium">{matchedCustomer?.name}</p>
            <p className="mt-1 text-muted-foreground">{matchedCustomer?.email}</p>
            {matchedCustomer?.phone ? (
              <p className="mt-1 text-muted-foreground">{matchedCustomer.phone}</p>
            ) : null}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button type="button" variant="outline" onClick={switchToMatchedCustomer}>
                Switch customer
              </Button>
            </AlertDialogAction>
            <AlertDialogAction asChild>
              <Button
                type="button"
                onClick={() => {
                  if (pendingLocalContact) applyLocalContact(pendingLocalContact);
                }}
              >
                Use for this order
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
