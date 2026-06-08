import type { ManualOrderFormController } from '@/app/features/manual-orders/hooks/use-manual-order-form';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Textarea } from '@repo/ui/textarea';
import { Loader2, MapPin, Search } from 'lucide-react';
import { ManualOrderErrorText, ManualOrderField } from './ManualOrderFields';

export function ManualOrderShippingAddressSection({
  controller,
}: {
  controller: ManualOrderFormController;
}) {
  const {
    form,
    formErrors,
    isVoid,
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
      <CardHeader>
        <CardTitle className="text-base">Shipping Address</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div className="relative md:col-span-2">
          <Label>Search address</Label>
          <div className="relative mt-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9 pr-9"
              value={addressQuery}
              disabled={isVoid || !form.customer_id}
              onFocus={() => setIsAddressMenuOpen(true)}
              onBlur={() => window.setTimeout(() => setIsAddressMenuOpen(false), 150)}
              onChange={(event) => {
                setAddressQuery(event.target.value);
                setIsAddressMenuOpen(true);
              }}
              placeholder="Start typing an address"
            />
            {addressSuggestions.isLoading || addressSuggestions.isFetching ? (
              <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
            ) : null}
          </div>
          {isAddressMenuOpen && addressQuery.trim().length ? (
            <div className="absolute left-0 right-0 z-50 mt-1 max-h-72 overflow-auto rounded-md border bg-background shadow-lg">
              {addressSuggestions.data?.length ? (
                addressSuggestions.data.map((address, index) => (
                  <button
                    key={`${address.display_name}-${index}`}
                    type="button"
                    className="flex w-full items-start gap-3 px-3 py-2 text-left hover:bg-muted"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => applyAddress(address)}
                  >
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <span>
                      <span className="block font-medium">
                        {address.address_line1 || address.display_name.split(',')[0]}
                      </span>
                      <span className="text-xs text-muted-foreground">{address.display_name}</span>
                    </span>
                  </button>
                ))
              ) : addressSuggestions.isLoading || addressSuggestions.isFetching ? (
                <div className="px-3 py-2 text-sm text-muted-foreground">
                  Searching addresses...
                </div>
              ) : (
                <div className="px-3 py-2 text-sm text-muted-foreground">No addresses found.</div>
              )}
            </div>
          ) : null}
        </div>

        <div className="md:col-span-2">
          <ManualOrderField
            label="Address line1"
            value={form.address_line1}
            disabled={isVoid || !form.customer_id}
            error={formErrors.address_line1}
            placeholder="Ladywood Middleway"
            onChange={(value) => setFormValue('address_line1', value)}
          />
        </div>
        <div className="md:col-span-2">
          <ManualOrderField
            label="Address line2"
            value={form.address_line2}
            disabled={isVoid || !form.customer_id}
            error={formErrors.address_line2}
            placeholder="Edgbaston"
            onChange={(value) => setFormValue('address_line2', value)}
          />
        </div>
        <ManualOrderField
          label="Country"
          value={form.country}
          disabled={isVoid || !form.customer_id}
          error={formErrors.country}
          placeholder="United Kingdom (UK)"
          onChange={(value) => setFormValue('country', value)}
        />
        <ManualOrderField
          label="City"
          value={form.city}
          disabled={isVoid || !form.customer_id}
          error={formErrors.city}
          placeholder="Birmingham"
          onChange={(value) => setFormValue('city', value)}
        />
        <ManualOrderField
          label="State"
          value={form.state}
          disabled={isVoid || !form.customer_id}
          error={formErrors.state}
          placeholder="England"
          onChange={(value) => setFormValue('state', value)}
        />
        <ManualOrderField
          label="Postal code"
          value={form.postal_code}
          disabled={isVoid || !form.customer_id}
          error={formErrors.postal_code || formErrors.zip_code}
          placeholder="B16 8HH"
          onChange={(value) => {
            setFormValue('postal_code', value);
            setFormValue('zip_code', value);
          }}
        />
        <div className="md:col-span-2">
          <Label>Shipping address note</Label>
          <Textarea
            className="mt-1"
            value={form.shipping_address}
            disabled={isVoid || !form.customer_id}
            placeholder="Delivery instructions or full address snapshot"
            onChange={(event) => setFormValue('shipping_address', event.target.value)}
          />
          <ManualOrderErrorText message={formErrors.shipping_address} />
        </div>
      </CardContent>
    </Card>
  );
}
