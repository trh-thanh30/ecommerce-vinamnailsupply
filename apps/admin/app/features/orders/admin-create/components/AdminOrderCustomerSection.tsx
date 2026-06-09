import type { AdminOrderCreateFormController } from '@/app/features/orders/admin-create/use-admin-order-create-form';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ErrorText, SearchBox, SuggestionMenu } from './form-controls';
import { QuickCreateCustomerDialog } from './QuickCreateCustomerDialog';

export function AdminOrderCustomerSection({
  controller,
}: {
  controller: AdminOrderCreateFormController;
}) {
  const {
    errors,
    customerQuery,
    customerSuggestions,
    isCustomerMenuOpen,
    isQuickCreateOpen,
    offlineCustomer,
    setCustomerQuery,
    setIsCustomerMenuOpen,
    setIsQuickCreateOpen,
    setOfflineCustomer,
    applyCustomer,
    quickCreateCustomer,
  } = controller;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Customer</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <SearchBox
            label="Find customer"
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
                    onClick={() => applyCustomer(customer)}
                  >
                    <span className="font-medium">{customer.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {customer.email} {customer.phone ? `- ${customer.phone}` : ''}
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
        <QuickCreateCustomerDialog
          open={isQuickCreateOpen}
          value={offlineCustomer}
          onOpenChange={setIsQuickCreateOpen}
          onChange={setOfflineCustomer}
          onSubmit={quickCreateCustomer}
        />
      </CardContent>
    </Card>
  );
}
