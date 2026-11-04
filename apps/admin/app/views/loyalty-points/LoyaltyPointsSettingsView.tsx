'use client';

import { useUnsavedChangesGuard } from '@/app/hooks/use-unsaved-changes-guard';

import { useFormSave } from '@/app/hooks/use-form-save';

import { DataTable, type Column } from '@/app/components/data-table/data-table';
import { TableSearch } from '@/app/components/data-table/table-filters';
import type { Customer } from '@/app/features/customers/api/customer.api';
import {
  useLoyaltyEligibleCustomers,
  useUpdateCustomerLoyaltyEnabled,
} from '@/app/features/customers/hooks/use-customers';
import {
  useLoyaltySetting,
  useUpdateLoyaltySetting,
} from '@/app/features/settings/hooks/use-settings';
import { SettingsGuideDialog } from '@/app/views/settings/components/SettingsGuideDialog';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Checkbox } from '@repo/ui/checkbox';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Clock, Coins, ReceiptText, RotateCcw, Save, ShieldCheck, Users } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type ExpirationMode = 'NEVER' | 'AFTER_DAYS' | 'END_OF_YEAR';
type RedemptionMode = 'ORDER_DISCOUNT' | 'PRODUCT_SUBTOTAL';

type LoyaltySettings = {
  isEnabled: boolean;
  moneyPerPoint: number | string;
  pointValue: number | string;
  awardAfterPayment: boolean;
  expirationMode: ExpirationMode;
  expirationDays: number | string;
  redemptionMode: RedemptionMode;
  minPointsToRedeem: number | string;
  maxRedeemPercent: number | string;
  allowCouponStacking: boolean;
};

const defaultSettings: LoyaltySettings = {
  isEnabled: true,
  moneyPerPoint: '1',
  pointValue: '0.01',
  awardAfterPayment: false,
  expirationMode: 'AFTER_DAYS',
  expirationDays: '365',
  redemptionMode: 'ORDER_DISCOUNT',
  minPointsToRedeem: '10',
  maxRedeemPercent: '30',
  allowCouponStacking: false,
};

const currencyFormatter = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
});

const expirationLabels: Record<ExpirationMode, string> = {
  NEVER: 'Never expire',
  AFTER_DAYS: 'Expire after fixed days',
  END_OF_YEAR: 'Expire at year end',
};

export function LoyaltyPointsSettingsView() {
  const toast = useToast();
  const { data: loyaltySetting, isLoading } = useLoyaltySetting();
  const { data: loyaltyCustomers = [], isLoading: isCustomersLoading } =
    useLoyaltyEligibleCustomers();
  const updateLoyaltySetting = useUpdateLoyaltySetting();
  const updateCustomerLoyalty = useUpdateCustomerLoyaltyEnabled();
  const [settings, setSettings] = useState<LoyaltySettings>(defaultSettings);
  const savedSettingsRef = useRef<LoyaltySettings>(defaultSettings);
  const [customerPage, setCustomerPage] = useState(1);
  const [customerPageSize, setCustomerPageSize] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 500);
  const disabled = isLoading || updateLoyaltySetting.isPending;
  const customerToggleDisabled = isCustomersLoading || updateCustomerLoyalty.isPending;
  const enabledCustomerCount = loyaltyCustomers.filter(
    (customer) => customer.loyalty_enabled,
  ).length;
  const allCustomersEnabled =
    loyaltyCustomers.length > 0 && enabledCustomerCount === loyaltyCustomers.length;
  const allCustomerChecked =
    allCustomersEnabled || (enabledCustomerCount > 0 ? 'indeterminate' : false);

  const filteredCustomers = useMemo(() => {
    if (!debouncedSearchQuery) return loyaltyCustomers;
    const query = debouncedSearchQuery.toLowerCase().trim();
    return loyaltyCustomers.filter((customer) => {
      const fullName = (customer.user?.full_name || '').toLowerCase();
      const username = (customer.username || '').toLowerCase();
      const email = (customer.email || '').toLowerCase();
      const phone = (customer.phone || '').toLowerCase();
      return (
        fullName.includes(query) ||
        username.includes(query) ||
        email.includes(query) ||
        phone.includes(query)
      );
    });
  }, [loyaltyCustomers, debouncedSearchQuery]);

  const customerTotalPages = Math.max(1, Math.ceil(filteredCustomers.length / customerPageSize));
  const paginatedCustomers = useMemo(() => {
    const start = (customerPage - 1) * customerPageSize;
    return filteredCustomers.slice(start, start + customerPageSize);
  }, [customerPage, customerPageSize, filteredCustomers]);

  useEffect(() => {
    setCustomerPage(1);
  }, [debouncedSearchQuery]);

  const preview = useMemo(() => {
    const sampleOrderValue = 50;
    const moneyPerPoint = Number(settings.moneyPerPoint) || 0;
    const pointValue = Number(settings.pointValue) || 0;
    const earnedPoints = Math.floor(sampleOrderValue / Math.max(moneyPerPoint, 0.01));
    const redeemValue = earnedPoints * pointValue;

    return {
      sampleOrderValue,
      earnedPoints,
      redeemValue,
    };
  }, [settings.moneyPerPoint, settings.pointValue]);

  const updateSetting = <K extends keyof LoyaltySettings>(key: K, value: LoyaltySettings[K]) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  useEffect(() => {
    if (!loyaltySetting) return;
    const baseline: LoyaltySettings = {
      isEnabled: loyaltySetting.is_enabled,
      moneyPerPoint: String(loyaltySetting.money_per_point),
      pointValue: String(loyaltySetting.point_value),
      awardAfterPayment: loyaltySetting.award_after_payment,
      expirationMode: loyaltySetting.expiration_mode,
      expirationDays: String(loyaltySetting.expiration_days),
      redemptionMode: loyaltySetting.redemption_mode,
      minPointsToRedeem: String(loyaltySetting.min_points_to_redeem),
      maxRedeemPercent: String(loyaltySetting.max_redeem_percent),
      allowCouponStacking: loyaltySetting.allow_coupon_stacking,
    };
    savedSettingsRef.current = baseline;
    setSettings(baseline);
  }, [loyaltySetting]);

  useEffect(() => {
    if (customerPage > customerTotalPages) {
      setCustomerPage(customerTotalPages);
    }
  }, [customerPage, customerTotalPages]);

  const submitSettings = async () => {
    try {
      await updateLoyaltySetting.mutateAsync({
        is_enabled: settings.isEnabled,
        money_per_point: Number(settings.moneyPerPoint) || 0,
        point_value: Number(settings.pointValue) || 0,
        award_after_payment: settings.awardAfterPayment,
        expiration_mode: settings.expirationMode,
        expiration_days: Number(settings.expirationDays) || 0,
        redemption_mode: settings.redemptionMode,
        min_points_to_redeem: Number(settings.minPointsToRedeem) || 0,
        max_redeem_percent: Number(settings.maxRedeemPercent) || 0,
        allow_coupon_stacking: settings.allowCouponStacking,
      });
      toast.success('Loyalty settings saved successfully');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save loyalty settings';
      toast.error(message);
    }
  };

  useUnsavedChangesGuard({
    isDirty: JSON.stringify(settings) !== JSON.stringify(savedSettingsRef.current),
    isSubmitting: updateLoyaltySetting.isPending,
  });

  const handleSave = useFormSave(
    JSON.stringify(settings) !== JSON.stringify(savedSettingsRef.current),
    disabled,
    submitSettings,
  );

  const handleReset = () => {
    setSettings(defaultSettings);
    toast.success('Loyalty settings reset to defaults');
  };

  const handleCustomerToggle = useCallback(
    async (customerId: string, loyaltyEnabled: boolean) => {
      try {
        await updateCustomerLoyalty.mutateAsync({
          customer_ids: [customerId],
          loyalty_enabled: loyaltyEnabled,
        });
        toast.success('Customer loyalty setting updated');
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Failed to update customer loyalty setting';
        toast.error(message);
      }
    },
    [toast, updateCustomerLoyalty],
  );

  const handleAllCustomerToggle = useCallback(
    async (loyaltyEnabled: boolean) => {
      try {
        await updateCustomerLoyalty.mutateAsync({
          all: true,
          loyalty_enabled: loyaltyEnabled,
        });
        toast.success(
          loyaltyEnabled
            ? 'Loyalty enabled for all registered customers'
            : 'Loyalty disabled for all registered customers',
        );
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Failed to update customer loyalty settings';
        toast.error(message);
      }
    },
    [toast, updateCustomerLoyalty],
  );

  const customerColumns = useMemo<Column<Customer>[]>(
    () => [
      {
        header: 'Customer',
        cell: (customer) => (
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">
              {customer.user?.full_name || customer.username || customer.email}
            </p>
            <p className="truncate text-xs text-foreground/70">{customer.email}</p>
          </div>
        ),
      },
      {
        header: 'Phone',
        className: 'text-foreground/70',
        cell: (customer) => customer.phone || '-',
      },
      {
        header: 'Points',
        className: 'text-right',
        cell: (customer) => customer.loyalty_points_balance.toLocaleString(),
      },
      {
        header: 'Enabled',
        className: 'text-center',
        cell: (customer) => (
          <div className="flex justify-center">
            <Checkbox
              checked={customer.loyalty_enabled}
              disabled={customerToggleDisabled}
              onCheckedChange={(checked) => handleCustomerToggle(customer.id, checked === true)}
            />
          </div>
        ),
      },
    ],
    [customerToggleDisabled, handleCustomerToggle],
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Loyalty Points</h1>
          <p className="text-sm text-muted-foreground">
            Configure how customers earn, expire, and redeem reward points.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
          <SettingsGuideDialog guide="loyalty" />
          <Button type="button" variant="outline" onClick={handleReset} disabled={disabled}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset
          </Button>
          <Button type="button" onClick={handleSave} disabled={disabled}>
            <Save className="mr-2 h-4 w-4" />
            {updateLoyaltySetting.isPending ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6 min-w-0">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Coins className="h-5 w-5 text-primary" />
                Earning Rate
              </CardTitle>
              <CardDescription>Set the conversion rate from order value to points.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="loyaltyStatus">Loyalty status</Label>
                <Select
                  value={settings.isEnabled ? 'enabled' : 'disabled'}
                  onValueChange={(value) => updateSetting('isEnabled', value === 'enabled')}
                  disabled={disabled}
                >
                  <SelectTrigger id="loyaltyStatus">
                    <SelectValue placeholder="Select loyalty status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="enabled">Enabled</SelectItem>
                    <SelectItem value="disabled">Disabled</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground ">
                  Customers can earn and redeem points only when loyalty points are enabled.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="moneyPerPoint">Spend amount to earn 1 point (GBP)</Label>
                  <Input
                    id="moneyPerPoint"
                    type="number"
                    min={0.01}
                    step={0.01}
                    disabled={disabled}
                    value={settings.moneyPerPoint}
                    onChange={(event) => updateSetting('moneyPerPoint', event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pointValue">Redemption value of 1 point (GBP)</Label>
                  <Input
                    id="pointValue"
                    type="number"
                    min={0}
                    step={0.01}
                    disabled={disabled}
                    value={settings.pointValue}
                    onChange={(event) => updateSetting('pointValue', event.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Award Conditions
              </CardTitle>
              <CardDescription>Choose when an order is eligible to add points.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="rounded-lg border bg-surface-subtle p-4">
                <p className="text-sm font-medium">Award points after order is delivered</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Customers earn points only after the order reaches the delivered status.
                </p>
              </div>

              <label className="flex items-start gap-3 rounded-lg border bg-surface-subtle p-4">
                <Checkbox
                  checked={settings.awardAfterPayment}
                  disabled={disabled}
                  onCheckedChange={(checked) =>
                    updateSetting('awardAfterPayment', checked === true)
                  }
                />
                <span className="space-y-1">
                  <span className="block text-sm font-medium">Require paid payment status</span>
                  <span className="block text-xs text-muted-foreground">
                    Points are awarded only when the order also has a successful payment.
                  </span>
                </span>
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Point Expiration
              </CardTitle>
              <CardDescription>Control when earned points expire.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="expirationMode">Expiration policy</Label>
                <Select
                  value={settings.expirationMode}
                  onValueChange={(value) =>
                    updateSetting('expirationMode', value as ExpirationMode)
                  }
                  disabled={disabled}
                >
                  <SelectTrigger id="expirationMode">
                    <SelectValue placeholder="Select expiration policy" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(expirationLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="expirationDays">Expiration days</Label>
                <Input
                  id="expirationDays"
                  type="number"
                  min={1}
                  step={1}
                  disabled={disabled || settings.expirationMode !== 'AFTER_DAYS'}
                  value={settings.expirationDays}
                  onChange={(event) => updateSetting('expirationDays', event.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ReceiptText className="h-5 w-5 text-primary" />
                Redemption Rules
              </CardTitle>
              <CardDescription>Define how customers can use points at checkout.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="redemptionMode">Apply points to</Label>
                  <Select
                    value={settings.redemptionMode}
                    onValueChange={(value) =>
                      updateSetting('redemptionMode', value as RedemptionMode)
                    }
                    disabled={disabled}
                  >
                    <SelectTrigger id="redemptionMode">
                      <SelectValue placeholder="Select rule" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ORDER_DISCOUNT">Order total</SelectItem>
                      <SelectItem value="PRODUCT_SUBTOTAL">Product subtotal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="minPointsToRedeem">Minimum points</Label>
                  <Input
                    id="minPointsToRedeem"
                    type="number"
                    min={0}
                    step={1}
                    disabled={disabled}
                    value={settings.minPointsToRedeem}
                    onChange={(event) => updateSetting('minPointsToRedeem', event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxRedeemPercent">Max order discount (%)</Label>
                  <Input
                    id="maxRedeemPercent"
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    disabled={disabled}
                    value={settings.maxRedeemPercent}
                    onChange={(event) => updateSetting('maxRedeemPercent', event.target.value)}
                  />
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-lg border bg-surface-subtle p-4">
                <Checkbox
                  checked={settings.allowCouponStacking}
                  disabled={disabled}
                  onCheckedChange={(checked) =>
                    updateSetting('allowCouponStacking', checked === true)
                  }
                />
                <span className="space-y-1">
                  <span className="block text-sm font-medium">Allow using points with coupons</span>
                  <span className="block text-xs text-muted-foreground">
                    When disabled, customers must choose either points or a coupon.
                  </span>
                </span>
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                Customer Access
              </CardTitle>
              <CardDescription>
                Choose which registered customers can earn and redeem loyalty points.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="flex items-center justify-between rounded-lg border bg-surface-subtle p-4">
                <span className="space-y-1">
                  <span className="block text-sm font-medium">Enable all registered customers</span>
                  <span className="block text-xs text-muted-foreground">
                    {enabledCustomerCount.toLocaleString()} of{' '}
                    {loyaltyCustomers.length.toLocaleString()} registered customers enabled.
                  </span>
                </span>
                <Checkbox
                  checked={allCustomerChecked}
                  disabled={customerToggleDisabled || loyaltyCustomers.length === 0}
                  onCheckedChange={(checked) => handleAllCustomerToggle(checked === true)}
                />
              </label>

              <TableSearch
                placeholder="Search customers by name, email, or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />

              <div className="[&_table]:min-w-full">
                <DataTable
                  data={paginatedCustomers}
                  columns={customerColumns}
                  isLoading={isCustomersLoading}
                  emptyMessage={
                    searchQuery ? 'No matching customers found.' : 'No registered customers found.'
                  }
                  currentPage={customerPage}
                  pageSize={customerPageSize}
                  totalItems={filteredCustomers.length}
                  totalPages={customerTotalPages}
                  onPageChange={setCustomerPage}
                  onPageSizeChange={(size) => {
                    setCustomerPageSize(size);
                    setCustomerPage(1);
                  }}
                  getRowId={(customer) => customer.id}
                  renderMobileCard={(customer) => (
                    <div className="overflow-hidden rounded-xl border bg-background shadow-sm">
                      <div className="p-4 space-y-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-base truncate">
                              {customer.user?.full_name || customer.username || customer.email}
                            </span>
                            <span className="text-xs text-muted-foreground truncate">
                              {customer.email}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs text-muted-foreground font-medium">
                              Enabled:
                            </span>
                            <Checkbox
                              checked={customer.loyalty_enabled}
                              disabled={customerToggleDisabled}
                              onCheckedChange={(checked) =>
                                handleCustomerToggle(customer.id, checked === true)
                              }
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 bg-surface-subtle p-3 rounded-lg border border-border/50">
                          <div className="flex flex-col min-w-0">
                            <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                              Phone
                            </span>
                            <span className="text-xs font-medium mt-0.5 truncate">
                              {customer.phone || '—'}
                            </span>
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                              Points Balance
                            </span>
                            <span className="text-sm font-bold text-primary mt-0.5">
                              {customer.loyalty_points_balance.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit lg:sticky lg:top-6">
          <CardHeader>
            <CardTitle>Rule Preview</CardTitle>
            <CardDescription>Example based on a sample order.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border bg-surface-subtle p-4">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Sample order</p>
              <p className="mt-1 text-2xl font-bold">
                {currencyFormatter.format(preview.sampleOrderValue)}
              </p>
            </div>
            <div className="grid gap-3">
              <div className="grid grid-cols-[1fr_auto] items-center gap-4 border-b pb-3 text-sm">
                <span className="min-w-0 text-muted-foreground">Earned points</span>
                <span className="whitespace-nowrap font-semibold">
                  {preview.earnedPoints.toLocaleString()}
                </span>
              </div>
              <div className="grid grid-cols-[1fr_auto] items-center gap-4 border-b pb-3 text-sm">
                <span className="min-w-0 text-muted-foreground">Redeem value</span>
                <span className="whitespace-nowrap font-semibold">
                  {currencyFormatter.format(preview.redeemValue)}
                </span>
              </div>
              <div className="grid grid-cols-[1fr_auto] items-center gap-4 border-b pb-3 text-sm">
                <span className="min-w-0 text-muted-foreground">Award state</span>
                <span className="max-w-40 text-right font-semibold">Delivered orders only</span>
              </div>
              <div className="grid grid-cols-[1fr_auto] items-center gap-4 text-sm">
                <span className="min-w-0 text-muted-foreground">Expiration</span>
                <span className="max-w-40 text-right font-semibold">
                  {expirationLabels[settings.expirationMode]}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
