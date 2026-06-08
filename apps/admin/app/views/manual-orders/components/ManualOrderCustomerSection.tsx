import type { ManualOrderFormController } from '@/app/features/manual-orders/hooks/use-manual-order-form';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Loader2, Plus, Search, X } from 'lucide-react';
import { ManualOrderErrorText, ManualOrderField } from './ManualOrderFields';

export function ManualOrderCustomerSection({
  controller,
}: {
  controller: ManualOrderFormController;
}) {
  const {
    form,
    formErrors,
    isVoid,
    customerQuery,
    customerSuggestions,
    isCustomerMenuOpen,
    isQuickCreateOpen,
    offlineCustomer,
    offlineCustomerErrors,
    createOfflineCustomer,
    setCustomerQuery,
    setIsCustomerMenuOpen,
    setIsQuickCreateOpen,
    setOfflineCustomerValue,
    setFormValue,
    applyCustomer,
    quickCreateCustomer,
    clearCustomer,
  } = controller;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Customer</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-3 md:col-span-2 lg:flex-row lg:items-end">
          <div className="relative flex-1">
            <Label>Find customer</Label>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9 pr-9"
                value={customerQuery}
                disabled={isVoid}
                onFocus={() => setIsCustomerMenuOpen(true)}
                onBlur={() => window.setTimeout(() => setIsCustomerMenuOpen(false), 150)}
                onChange={(event) => {
                  setCustomerQuery(event.target.value);
                  setIsCustomerMenuOpen(true);
                }}
                placeholder="Type customer name, email, or phone"
              />
              {form.customer_id && !isVoid ? (
                <button
                  type="button"
                  onClick={clearCustomer}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="Clear customer"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : customerSuggestions.isLoading || customerSuggestions.isFetching ? (
                <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
              ) : null}
            </div>
            <ManualOrderErrorText message={formErrors.customer_id} />
            {isCustomerMenuOpen && customerQuery.trim().length ? (
              <div className="absolute left-0 right-0 z-50 mt-1 max-h-72 overflow-auto rounded-md border bg-background shadow-lg">
                {customerSuggestions.isLoading || customerSuggestions.isFetching ? (
                  <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Searching customers...
                  </div>
                ) : customerSuggestions.data?.length ? (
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
                  <div className="px-3 py-2 text-sm text-muted-foreground">No customers found.</div>
                )}
              </div>
            ) : null}
          </div>

          <Dialog open={isQuickCreateOpen} onOpenChange={setIsQuickCreateOpen}>
            <DialogTrigger asChild>
              <Button type="button" variant="outline" className="gap-2" disabled={isVoid}>
                <Plus className="h-4 w-4" />
                Quick Create Customer
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Quick Create Customer</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <Label>Full name</Label>
                  <Input
                    className="mt-1"
                    placeholder="Jane Doe"
                    value={offlineCustomer.full_name}
                    onChange={(event) => setOfflineCustomerValue('full_name', event.target.value)}
                  />
                  <ManualOrderErrorText message={offlineCustomerErrors.full_name} />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    className="mt-1"
                    placeholder="jane@example.com"
                    value={offlineCustomer.email}
                    onChange={(event) => setOfflineCustomerValue('email', event.target.value)}
                  />
                  <ManualOrderErrorText message={offlineCustomerErrors.email} />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input
                    className="mt-1"
                    placeholder="+44 7700 900123"
                    value={offlineCustomer.phone}
                    onChange={(event) => setOfflineCustomerValue('phone', event.target.value)}
                  />
                  <ManualOrderErrorText message={offlineCustomerErrors.phone} />
                </div>
                <div>
                  <Label>Customer tier</Label>
                  <Select
                    value={offlineCustomer.customer_tier}
                    onValueChange={(value) =>
                      setOfflineCustomerValue('customer_tier', value as 'MEMBER' | 'WHOLESALE')
                    }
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
              </div>
              <div className="flex items-center w-full justify-end gap-2 mt-2">
                <Button
                  className="cursor-pointer"
                  onClick={() => setIsQuickCreateOpen(false)}
                  variant={'outline'}
                  disabled={createOfflineCustomer.isPending}
                >
                  Cancel
                </Button>
                <Button
                  className="cursor-pointer"
                  onClick={quickCreateCustomer}
                  disabled={createOfflineCustomer.isPending}
                >
                  {createOfflineCustomer.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : null}
                  Create Customer
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <ManualOrderField
          label="Receiver name"
          value={form.receiver_name}
          disabled={true}
          error={formErrors.receiver_name}
          placeholder="Jane Doe"
          onChange={(value) => setFormValue('receiver_name', value)}
        />
        <ManualOrderField
          label="Email"
          value={form.email}
          disabled={true}
          error={formErrors.email}
          placeholder="jane@example.com"
          onChange={(value) => setFormValue('email', value)}
        />
        <ManualOrderField
          label="Phone"
          value={form.receiver_phone}
          disabled={true}
          error={formErrors.receiver_phone}
          placeholder="+44 7700 900123"
          onChange={(value) => setFormValue('receiver_phone', value)}
        />
        <div>
          <Label>Customer tier</Label>
          <Select
            value={form.customer_tier}
            disabled={true}
            onValueChange={(value) =>
              setFormValue('customer_tier', value as 'MEMBER' | 'WHOLESALE')
            }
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
      </CardContent>
    </Card>
  );
}
