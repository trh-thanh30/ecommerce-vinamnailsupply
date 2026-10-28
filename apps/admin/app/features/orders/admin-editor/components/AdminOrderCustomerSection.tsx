import type { AdminOrderEditorController } from '@/app/features/orders/admin-editor/model/controller';
import { getMissingShippingAddressFields } from '@/app/features/orders/admin-editor/utils/utils';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Skeleton } from '@repo/ui/skeleton';
import { AlertTriangle, Pencil, X } from 'lucide-react';
import { useState } from 'react';
import { EditCustomerContactDialog } from './EditCustomerContactDialog';
import { EditShippingAddressDialog } from './EditShippingAddressDialog';
import { ErrorText, SearchBox, SuggestionMenu } from './form-controls';
import { QuickCreateCustomerDialog } from './QuickCreateCustomerDialog';

export function AdminOrderCustomerSection({
  controller,
}: {
  controller: AdminOrderEditorController;
}) {
  const [isContactDialogOpen, setIsContactDialogOpen] = useState(false);
  const [isShippingDialogOpen, setIsShippingDialogOpen] = useState(false);
  const {
    form,
    errors,
    customerQuery,
    customerSuggestions,
    isCustomerMenuOpen,
    isQuickCreateOpen,
    isCustomerHydrating,
    isApplyingCustomer,
    offlineCustomer,
    offlineCustomerErrors,
    setCustomerQuery,
    setIsCustomerMenuOpen,
    setIsQuickCreateOpen,
    setOfflineCustomer,
    applyCustomer,
    clearCustomer,
    quickCreateCustomer,
  } = controller;
  const { success } = useToast();
  const hasSelectedCustomer = Boolean(form.customer_id);
  const missingShippingAddressFields =
    form.fulfillment_method === 'SHIPPING' ? getMissingShippingAddressFields(form) : [];
  const canChangeCustomer = controller.canEditField('customer_id');
  const canEditContact = ['receiver_name', 'email', 'receiver_phone'].some((field) =>
    controller.canEditField(field as 'receiver_name' | 'email' | 'receiver_phone'),
  );
  const canEditAddress = ['address_id', 'shipping_address', 'zip_code'].some((field) =>
    controller.canEditField(field as 'address_id' | 'shipping_address' | 'zip_code'),
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">
          Customer{form.fulfillment_method === 'PICKUP' ? ' (optional)' : ''}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isApplyingCustomer ? (
          <div className="min-h-85 space-y-4">
            <div className="rounded-md border bg-surface-subtle p-4">
              <div className="space-y-3">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
            <div className="border-t pt-4">
              <div className="mb-3 flex items-center justify-between">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-7 w-7 rounded-md" />
              </div>
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="mt-2 h-4 w-1/2" />
            </div>
            <div className="border-t pt-4">
              <div className="mb-3 flex items-center justify-between">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-7 w-7 rounded-md" />
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-5/6" />
              <Skeleton className="mt-2 h-4 w-1/3" />
            </div>
          </div>
        ) : hasSelectedCustomer ? (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-primary">{form.receiver_name}</p>
                <p className="mt-2 text-sm">
                  <span className="text-muted-foreground">Current order</span>
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={clearCustomer}
                disabled={!canChangeCustomer}
              >
                <X className="h-4 w-4 text-muted-foreground" />
              </Button>
            </div>

            <div className="min-h-22 border-t pt-4">
              <div className="mb-2 flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold">Contact information</h3>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  disabled={isCustomerHydrating || !canEditContact}
                  onClick={() => setIsContactDialogOpen(true)}
                >
                  <Pencil className="h-4 w-4 text-muted-foreground" />
                </Button>
              </div>
              {isCustomerHydrating ? (
                <div className="space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ) : (
                <>
                  <p className="wrap-break-word text-sm text-gray-800">
                    {form.email || 'No email'}
                  </p>
                  <p className="mt-1 text-sm text-gray-800">
                    {form.receiver_phone || 'No phone number'}
                  </p>
                </>
              )}
            </div>

            <div className="border-t pt-4">
              <div className="mb-2 flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold">
                  {form.fulfillment_method === 'PICKUP'
                    ? 'Customer address (optional)'
                    : 'Shipping address'}
                </h3>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  disabled={isCustomerHydrating || !canEditAddress}
                  onClick={() => setIsShippingDialogOpen(true)}
                >
                  <Pencil className="h-4 w-4 text-muted-foreground" />
                </Button>
              </div>
              {isCustomerHydrating ? (
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-1/3" />
                  <div className="mt-3 rounded-md border border-muted bg-surface-subtle p-3">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="mt-2 h-3 w-4/5" />
                  </div>
                </div>
              ) : (
                <>
                  <p className="whitespace-pre-line text-sm">{form.shipping_address || '-'}</p>
                  <p className="mt-1 text-sm">{form.country || '-'}</p>
                </>
              )}
              {!isCustomerHydrating && missingShippingAddressFields.length ? (
                <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-900">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div>
                        <p className="text-sm font-semibold">Shipping address is missing</p>
                        <p className="mt-1 text-xs text-amber-800">
                          Missing: {missingShippingAddressFields.join(', ')}
                        </p>
                        <p className="mt-1 text-xs text-amber-800">
                          You can still push to shipping after confirming the warning.
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
                        onClick={() => setIsShippingDialogOpen(true)}
                        disabled={!canEditAddress}
                      >
                        Complete address
                      </Button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            <EditCustomerContactDialog
              controller={controller}
              open={isContactDialogOpen}
              onOpenChange={setIsContactDialogOpen}
            />
            <EditShippingAddressDialog
              controller={controller}
              open={isShippingDialogOpen}
              onOpenChange={setIsShippingDialogOpen}
            />
          </div>
        ) : canChangeCustomer ? (
          <>
            <div className="relative">
              <SearchBox
                label="Find customer"
                className="placeholder:text-sm text-sm"
                value={customerQuery}
                placeholder="Search name, email, or phone"
                loading={customerSuggestions.isLoading || customerSuggestions.isFetching}
                onChange={(value) => {
                  setCustomerQuery(value);
                  setIsCustomerMenuOpen(true);
                }}
                onFocus={() => setIsCustomerMenuOpen(true)}
                onBlur={() => window.setTimeout(() => setIsCustomerMenuOpen(false), 150)}
              />
              <ErrorText message={errors.customer_id} />
              {isCustomerMenuOpen && customerQuery.trim().length ? (
                <SuggestionMenu>
                  {customerSuggestions.data?.length ? (
                    customerSuggestions.data.map((customer) => (
                      <button
                        key={customer.id}
                        type="button"
                        className="flex w-full flex-col px-3 py-2 text-left hover:bg-muted"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                          applyCustomer(customer);
                          success('Customer applied successfully');
                        }}
                        disabled={isApplyingCustomer}
                      >
                        <span className="font-medium">{customer.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {customer.email} {customer.phone ? `- ${customer.phone}` : ''}
                        </span>
                        <span className="mt-1 text-xs text-muted-foreground">
                          {customer.address_count
                            ? `${customer.address_count} saved address${
                                customer.address_count > 1 ? 'es' : ''
                              }`
                            : 'No saved address'}
                          {customer.default_address_summary
                            ? ` - Default: ${customer.default_address_summary}`
                            : ''}
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-sm text-muted-foreground">
                      {customerSuggestions.isLoading || customerSuggestions.isFetching
                        ? 'Searching customers...'
                        : 'No customers found.'}
                    </div>
                  )}
                </SuggestionMenu>
              ) : null}
            </div>
            {form.fulfillment_method === 'PICKUP' ? (
              <p className="text-xs text-muted-foreground">
                Leave this empty for an anonymous walk-in sale.
              </p>
            ) : null}
            <QuickCreateCustomerDialog
              open={isQuickCreateOpen}
              addressRequired={false}
              value={offlineCustomer}
              errors={offlineCustomerErrors}
              onOpenChange={setIsQuickCreateOpen}
              onChange={setOfflineCustomer}
              onSubmit={quickCreateCustomer}
            />
          </>
        ) : (
          <div className="rounded-md border border-slate-200 bg-surface-subtle px-3 py-3 text-sm text-slate-600 dark:text-slate-300">
            Customer information is locked for this order lifecycle.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
