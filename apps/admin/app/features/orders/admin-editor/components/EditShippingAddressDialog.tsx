'use client';

import { commonApi, type AddressSuggestion } from '@/app/features/common/api/common.api';
import { customerApi, type CustomerAddress } from '@/app/features/customers/api/customer.api';
import {
  formatCustomerAddress,
  selectPreferredCustomerAddress,
} from '@/app/features/orders/admin-editor/utils/address-utils';
import type { AdminOrderFormState } from '@/app/features/orders/admin-editor/model/types';
import type { AdminOrderEditorController } from '@/app/features/orders/admin-editor/model/controller';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useToast } from '@repo/shared';
import { Badge } from '@/app/components/Badge';
import { Button } from '@repo/ui/button';
import { Checkbox } from '@repo/ui/checkbox';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@repo/ui/dialog';
import { Label } from '@repo/ui/label';
import { Textarea } from '@repo/ui/textarea';
import { useQuery } from '@tanstack/react-query';
import { Check, Loader2, MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ErrorText, Field, SearchBox, SuggestionMenu } from './form-controls';

type ShippingAddressDraft = Pick<
  AdminOrderFormState,
  | 'address_id'
  | 'address_line1'
  | 'address_line2'
  | 'city'
  | 'state'
  | 'country'
  | 'postal_code'
  | 'zip_code'
  | 'shipping_address'
  | 'save_address'
>;

function formatAddress(parts: Array<string | null | undefined>) {
  return parts.filter(Boolean).join(', ');
}

function draftFromForm(form: AdminOrderFormState): ShippingAddressDraft {
  return {
    address_id: form.address_id,
    address_line1: form.address_line1,
    address_line2: form.address_line2,
    city: form.city,
    state: form.state,
    country: form.country,
    postal_code: form.postal_code,
    zip_code: form.zip_code,
    shipping_address: form.shipping_address,
    save_address: form.save_address,
  };
}

function draftFromCustomerAddress(address: CustomerAddress): ShippingAddressDraft {
  return {
    address_id: address.id,
    address_line1: address.address_line1,
    address_line2: address.address_line2 || '',
    city: address.city,
    state: address.state || '',
    country: address.country || 'United Kingdom',
    postal_code: address.postal_code,
    zip_code: address.postal_code,
    shipping_address: address.note || formatCustomerAddress(address),
    save_address: false,
  };
}

function draftFromSuggestion(address: AddressSuggestion): ShippingAddressDraft {
  return {
    address_id: '',
    address_line1: address.address_line1,
    address_line2: address.address_line2 || '',
    city: address.city,
    state: address.state || '',
    country: address.country || 'United Kingdom',
    postal_code: address.postal_code,
    zip_code: address.postal_code,
    shipping_address: formatAddress([
      address.address_line1,
      address.address_line2,
      address.city,
      address.state,
      address.country,
    ]),
    save_address: true,
  };
}

function hasAddressDraftContent(draft: ShippingAddressDraft) {
  return Boolean(
    draft.address_id ||
    draft.address_line1.trim() ||
    draft.address_line2.trim() ||
    draft.city.trim() ||
    draft.state.trim() ||
    draft.postal_code.trim() ||
    draft.zip_code.trim() ||
    draft.shipping_address.trim(),
  );
}

export function EditShippingAddressDialog({
  controller,
  open,
  onOpenChange,
}: {
  controller: AdminOrderEditorController;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const toast = useToast();
  const { errors, form, setFormValue } = controller;
  const canSaveAddress = controller.mode === 'create';
  const customerId = form.customer_id;
  const [draft, setDraft] = useState<ShippingAddressDraft>(() => draftFromForm(form));
  const hasEditedAddressRef = useRef(false);
  const [addressQuery, setAddressQuery] = useState('');
  const [isAddressMenuOpen, setIsAddressMenuOpen] = useState(false);
  const debouncedAddressQuery = useDebounce(addressQuery, 500);
  const {
    data: customer,
    isFetching: isCustomerFetching,
    refetch: refetchCustomer,
  } = useQuery({
    queryKey: ['admin-order-editor', 'shipping-address', customerId],
    queryFn: () => customerApi.getById(customerId),
    enabled: false,
    staleTime: 0,
  });
  const addressSuggestions = useQuery({
    queryKey: ['admin-order-editor', 'address-suggestions', debouncedAddressQuery.trim()],
    queryFn: () => commonApi.searchAddresses(debouncedAddressQuery.trim()),
    enabled: debouncedAddressQuery.trim().length >= 1,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    hasEditedAddressRef.current = false;
    setDraft(draftFromForm(form));
    setAddressQuery('');
    setIsAddressMenuOpen(false);

    if (customerId) {
      void refetchCustomer();
    }
  }, [customerId, form, open, refetchCustomer]);

  useEffect(() => {
    if (!open || !customer?.addresses?.length) {
      return;
    }

    if (hasEditedAddressRef.current || hasAddressDraftContent(draft)) {
      return;
    }

    const preferredAddress = selectPreferredCustomerAddress(customer.addresses);

    if (preferredAddress) {
      setDraft(draftFromCustomerAddress(preferredAddress));
    }
  }, [customer, draft, open]);

  const setEditableAddressValue = <Key extends keyof ShippingAddressDraft>(
    key: Key,
    value: ShippingAddressDraft[Key],
  ) => {
    hasEditedAddressRef.current = true;
    setDraft((current) => ({
      ...current,
      [key]: value,
      address_id: '',
      save_address: canSaveAddress,
    }));
  };

  const applyAddress = (address: AddressSuggestion) => {
    hasEditedAddressRef.current = true;
    setDraft({ ...draftFromSuggestion(address), save_address: canSaveAddress });
    setAddressQuery(address.display_name);
    setIsAddressMenuOpen(false);
  };

  const savedAddresses = customer?.addresses ?? [];

  const save = () => {
    setFormValue('address_id', draft.save_address ? '' : draft.address_id);
    setFormValue('address_line1', draft.address_line1);
    setFormValue('address_line2', draft.address_line2);
    setFormValue('city', draft.city);
    setFormValue('state', draft.state);
    setFormValue('country', draft.country);
    setFormValue('postal_code', draft.postal_code);
    setFormValue('zip_code', draft.postal_code);
    setFormValue('shipping_address', draft.shipping_address);
    setFormValue('save_address', draft.save_address);
    onOpenChange(false);
    toast.success('Shipping address updated locally');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100vw-2rem)] max-w-6xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {form.fulfillment_method === 'PICKUP'
              ? 'Customer address (optional)'
              : 'Shipping address'}
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="space-y-3 border-b pb-5 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold">Saved addresses</h3>
            </div>
            <div className="max-h-90 space-y-2 overflow-y-auto pr-1">
              {isCustomerFetching ? (
                <div className="flex items-center gap-2 rounded-md border p-3 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading addresses...
                </div>
              ) : savedAddresses.length ? (
                savedAddresses.map((address) => {
                  const isSelected = !draft.save_address && draft.address_id === address.id;

                  return (
                    <button
                      key={address.id}
                      type="button"
                      className={`w-full rounded-md border p-3 text-left transition hover:border-primary/60 hover:bg-muted/40 ${
                        isSelected ? 'border-primary bg-surface-subtle' : 'bg-background'
                      }`}
                      onClick={() => {
                        hasEditedAddressRef.current = true;
                        setDraft(draftFromCustomerAddress(address));
                      }}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="min-w-0">
                          <span className="flex items-center gap-2 text-sm font-medium">
                            <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
                            <span className="truncate">
                              {address.receiver_name || address.address_line1}
                            </span>
                          </span>
                          <span className="mt-2 block text-xs leading-5 text-muted-foreground">
                            {formatCustomerAddress(address)}
                          </span>
                          <span className="mt-1 block text-xs font-medium">
                            {address.postal_code}
                          </span>
                        </span>
                        {isSelected ? <Check className="h-4 w-4 shrink-0 text-primary" /> : null}
                      </span>
                      {address.is_default ? <Badge className="mt-3">Default</Badge> : null}
                    </button>
                  );
                })
              ) : (
                <div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                  This customer has no saved addresses yet.
                </div>
              )}
            </div>
          </aside>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="relative md:col-span-2">
              <SearchBox
                label="Search address"
                value={addressQuery}
                placeholder="Start typing an address"
                loading={addressSuggestions.isLoading || addressSuggestions.isFetching}
                onChange={(value) => {
                  setAddressQuery(value);
                  setIsAddressMenuOpen(true);
                }}
                onFocus={() => setIsAddressMenuOpen(true)}
                onBlur={() => window.setTimeout(() => setIsAddressMenuOpen(false), 150)}
              />
              {isAddressMenuOpen && addressQuery.trim().length ? (
                <SuggestionMenu>
                  {addressSuggestions.data?.length ? (
                    addressSuggestions.data.map((address, index) => (
                      <button
                        key={`${address.display_name}-${index}`}
                        type="button"
                        className="flex w-full flex-col px-3 py-2 text-left hover:bg-muted"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => applyAddress(address)}
                      >
                        <span className="font-medium">
                          {address.address_line1 || address.display_name.split(',')[0]}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {address.display_name}
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-sm text-muted-foreground">
                      {addressSuggestions.isLoading || addressSuggestions.isFetching
                        ? 'Searching addresses...'
                        : 'No addresses found.'}
                    </div>
                  )}
                </SuggestionMenu>
              ) : null}
            </div>

            <Field
              label="Address line 1"
              value={draft.address_line1}
              error={errors.address_line1}
              placeholder="Address line 1"
              onChange={(value) => setEditableAddressValue('address_line1', value)}
            />
            <Field
              label="Address line 2"
              value={draft.address_line2}
              placeholder="Address line 2"
              onChange={(value) => setEditableAddressValue('address_line2', value)}
            />
            <Field
              label="City"
              value={draft.city}
              error={errors.city}
              placeholder="City"
              onChange={(value) => setEditableAddressValue('city', value)}
            />
            <Field
              label="Postal code"
              value={draft.postal_code}
              error={errors.postal_code || errors.zip_code}
              placeholder="Postcode"
              onChange={(value) => {
                setEditableAddressValue('postal_code', value);
                setEditableAddressValue('zip_code', value);
              }}
            />
            <Field
              label="State"
              value={draft.state}
              placeholder="State"
              onChange={(value) => setEditableAddressValue('state', value)}
            />
            <Field
              label="Country"
              value={draft.country}
              error={errors.country}
              placeholder="Country"
              onChange={(value) => setEditableAddressValue('country', value)}
            />
            <div className="md:col-span-2">
              <Label>Shipping details</Label>
              <Textarea
                className="mt-1 min-h-24"
                value={draft.shipping_address}
                placeholder="Full delivery address or delivery instructions"
                onChange={(event) =>
                  setEditableAddressValue('shipping_address', event.target.value)
                }
              />
              <ErrorText message={errors.shipping_address} />
            </div>
            {canSaveAddress ? (
              <>
                <label className="flex items-center gap-2 md:col-span-2">
                  <Checkbox
                    checked={draft.save_address}
                    onCheckedChange={(value) => {
                      const checked = Boolean(value);
                      setDraft((current) => ({
                        ...current,
                        save_address: checked,
                        address_id: checked ? '' : current.address_id,
                      }));
                    }}
                  />
                  <span className="text-sm">
                    Save as a new address in the customer address book
                  </span>
                </label>
                <p className="-mt-2 text-xs text-muted-foreground md:col-span-2">
                  Existing saved addresses are not overwritten. If this is unchecked, the address is
                  used only for this order.
                </p>
              </>
            ) : (
              <p className="text-xs text-muted-foreground md:col-span-2">
                This changes the order snapshot only. Saved addresses remain unchanged.
              </p>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={save} disabled={isCustomerFetching}>
            {isCustomerFetching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Save address
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
