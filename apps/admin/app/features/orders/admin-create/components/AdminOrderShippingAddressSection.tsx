import type { AdminOrderCreateFormController } from '@/app/features/orders/admin-create/use-admin-order-create-form';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Checkbox } from '@repo/ui/checkbox';
import { Label } from '@repo/ui/label';
import { Textarea } from '@repo/ui/textarea';
import { ErrorText, Field, SearchBox, SuggestionMenu } from './form-controls';

export function AdminOrderShippingAddressSection({
  controller,
}: {
  controller: AdminOrderCreateFormController;
}) {
  const {
    form,
    errors,
    addressQuery,
    addressSuggestions,
    isAddressMenuOpen,
    setAddressQuery,
    setIsAddressMenuOpen,
    setFormValue,
    applyAddress,
  } = controller;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Shipping Address</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div className="relative md:col-span-2">
          <SearchBox
            label="Search address"
            value={addressQuery}
            placeholder="Start typing an address"
            loading={addressSuggestions.isLoading || addressSuggestions.isFetching}
            disabled={!form.customer_id}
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
                    className="flex w-full items-start gap-3 px-3 py-2 text-left hover:bg-muted"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => applyAddress(address)}
                  >
                    <span>
                      <span className="block font-medium">
                        {address.address_line1 || address.display_name.split(',')[0]}
                      </span>
                      <span className="text-xs text-muted-foreground">{address.display_name}</span>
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
          value={form.address_line1}
          error={errors.address_line1}
          placeholder="Address line 1"
          onChange={(value) => setFormValue('address_line1', value)}
        />
        <Field
          label="Address line 2"
          value={form.address_line2}
          placeholder="Address line 2"
          onChange={(value) => setFormValue('address_line2', value)}
        />
        <Field
          label="City"
          value={form.city}
          error={errors.city}
          placeholder="City"
          onChange={(value) => setFormValue('city', value)}
        />
        <Field
          label="Postal code"
          value={form.postal_code}
          error={errors.postal_code || errors.zip_code}
          placeholder="Postcode"
          onChange={(value) => {
            setFormValue('postal_code', value);
            setFormValue('zip_code', value);
          }}
        />
        <Field
          label="State"
          value={form.state}
          placeholder="State"
          onChange={(value) => setFormValue('state', value)}
        />
        <Field
          label="Country"
          value={form.country}
          error={errors.country}
          placeholder="Country"
          onChange={(value) => setFormValue('country', value)}
        />
        <div className="md:col-span-2">
          <Label>Shipping details</Label>
          <Textarea
            className="mt-1"
            value={form.shipping_address}
            placeholder="Full delivery address or delivery instructions"
            onChange={(event) => setFormValue('shipping_address', event.target.value)}
          />
          <ErrorText message={errors.shipping_address} />
        </div>
        <label className="flex items-center gap-2 md:col-span-2">
          <Checkbox
            checked={form.save_address}
            onCheckedChange={(value) => setFormValue('save_address', Boolean(value))}
          />
          <span className="text-sm">Save this address to the customer address book</span>
        </label>
      </CardContent>
    </Card>
  );
}
