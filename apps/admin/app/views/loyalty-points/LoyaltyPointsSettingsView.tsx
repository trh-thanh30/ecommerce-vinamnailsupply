'use client';

import {
  useLoyaltySetting,
  useUpdateLoyaltySetting,
} from '@/app/features/settings/hooks/use-settings';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Checkbox } from '@repo/ui/checkbox';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Clock, Coins, ReceiptText, RotateCcw, Save, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

type ExpirationMode = 'NEVER' | 'AFTER_DAYS' | 'END_OF_YEAR';
type RedemptionMode = 'ORDER_DISCOUNT' | 'PRODUCT_SUBTOTAL';

type LoyaltySettings = {
  isEnabled: boolean;
  moneyPerPoint: number;
  pointValue: number;
  awardAfterPayment: boolean;
  expirationMode: ExpirationMode;
  expirationDays: number;
  redemptionMode: RedemptionMode;
  minPointsToRedeem: number;
  maxRedeemPercent: number;
  allowCouponStacking: boolean;
};

const defaultSettings: LoyaltySettings = {
  isEnabled: true,
  moneyPerPoint: 1,
  pointValue: 0.01,
  awardAfterPayment: false,
  expirationMode: 'AFTER_DAYS',
  expirationDays: 365,
  redemptionMode: 'ORDER_DISCOUNT',
  minPointsToRedeem: 10,
  maxRedeemPercent: 30,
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
  const updateLoyaltySetting = useUpdateLoyaltySetting();
  const [settings, setSettings] = useState<LoyaltySettings>(defaultSettings);
  const disabled = isLoading || updateLoyaltySetting.isPending;

  const preview = useMemo(() => {
    const sampleOrderValue = 50;
    const earnedPoints = Math.floor(sampleOrderValue / Math.max(settings.moneyPerPoint, 0.01));
    const redeemValue = earnedPoints * settings.pointValue;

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
    setSettings({
      isEnabled: loyaltySetting.is_enabled,
      moneyPerPoint: Number(loyaltySetting.money_per_point),
      pointValue: Number(loyaltySetting.point_value),
      awardAfterPayment: loyaltySetting.award_after_payment,
      expirationMode: loyaltySetting.expiration_mode,
      expirationDays: loyaltySetting.expiration_days,
      redemptionMode: loyaltySetting.redemption_mode,
      minPointsToRedeem: loyaltySetting.min_points_to_redeem,
      maxRedeemPercent: loyaltySetting.max_redeem_percent,
      allowCouponStacking: loyaltySetting.allow_coupon_stacking,
    });
  }, [loyaltySetting]);

  const handleSave = async () => {
    try {
      await updateLoyaltySetting.mutateAsync({
        is_enabled: settings.isEnabled,
        money_per_point: settings.moneyPerPoint,
        point_value: settings.pointValue,
        award_after_payment: settings.awardAfterPayment,
        expiration_mode: settings.expirationMode,
        expiration_days: settings.expirationDays,
        redemption_mode: settings.redemptionMode,
        min_points_to_redeem: settings.minPointsToRedeem,
        max_redeem_percent: settings.maxRedeemPercent,
        allow_coupon_stacking: settings.allowCouponStacking,
      });
      toast.success('Loyalty settings saved successfully');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save loyalty settings';
      toast.error(message);
    }
  };

  const handleReset = () => {
    setSettings(defaultSettings);
    toast.success('Loyalty settings reset to defaults');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Loyalty Points</h1>
          <p className="text-sm text-muted-foreground">
            Configure how customers earn, expire, and redeem reward points.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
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

      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="space-y-6">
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
                    onChange={(event) =>
                      updateSetting('moneyPerPoint', Number(event.target.value) || 0)
                    }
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
                    onChange={(event) =>
                      updateSetting('pointValue', Number(event.target.value) || 0)
                    }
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
              <div className="rounded-lg border bg-muted/20 p-4">
                <p className="text-sm font-medium">Award points after order is delivered</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Customers earn points only after the order reaches the delivered status.
                </p>
              </div>

              <label className="flex items-start gap-3 rounded-lg border bg-muted/20 p-4">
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
                  onChange={(event) =>
                    updateSetting('expirationDays', Number(event.target.value) || 0)
                  }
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
                    onChange={(event) =>
                      updateSetting('minPointsToRedeem', Number(event.target.value) || 0)
                    }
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
                    onChange={(event) =>
                      updateSetting('maxRedeemPercent', Number(event.target.value) || 0)
                    }
                  />
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-lg border bg-muted/20 p-4">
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
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Rule Preview</CardTitle>
            <CardDescription>Example based on a sample order.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border bg-muted/20 p-4">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Sample order</p>
              <p className="mt-1 text-2xl font-bold">
                {currencyFormatter.format(preview.sampleOrderValue)}
              </p>
            </div>
            <div className="grid gap-3">
              <div className="flex items-center justify-between border-b pb-3 text-sm">
                <span className="text-muted-foreground">Earned points</span>
                <span className="font-semibold">{preview.earnedPoints.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between border-b pb-3 text-sm">
                <span className="text-muted-foreground">Redeem value</span>
                <span className="font-semibold">
                  {currencyFormatter.format(preview.redeemValue)}
                </span>
              </div>
              <div className="flex items-center justify-between border-b pb-3 text-sm">
                <span className="text-muted-foreground">Award state</span>
                <span className="font-semibold">Delivered orders only</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Expiration</span>
                <span className="font-semibold">{expirationLabels[settings.expirationMode]}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
