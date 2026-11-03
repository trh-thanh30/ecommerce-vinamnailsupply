'use client';

import { useDiscardConfirmation } from '@/app/components/ui/discard-button';

import { CategoryMultiSelect } from '@/app/features/categories/components/CategoryMultiSelect';
import { ProductMultiSelect } from '@/app/features/products/components/ProductMultiSelect';
import { useCreateCoupon, useUpdateCoupon } from '@/app/features/coupons/hooks/use-coupons';
import { couponSchema, type CouponFormValues } from '@/app/schema/coupon.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Checkbox } from '@repo/ui/checkbox';
import { DateTimePicker } from '@repo/ui/date-time-picker';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { ChevronLeft, Loader2, MoreHorizontal, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';

interface CouponFormProps {
  couponId?: string;
  initialData?: Partial<CouponFormValues> & {
    selected_products?: Array<{ id: string; name: string }>;
  };
  mode?: 'create' | 'edit';
}

const toApiDateTime = (value?: string | null) => {
  if (!value) return null;
  return new Date(value).toISOString();
};

export function CouponForm({ couponId, initialData, mode = 'create' }: CouponFormProps) {
  const router = useRouter();
  const toast = useToast();
  const createCoupon = useCreateCoupon();
  const updateCoupon = useUpdateCoupon(couponId ?? '');
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);

  const isSubmitting = createCoupon.isPending || updateCoupon.isPending;

  const form = useForm<CouponFormValues>({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      code: initialData?.code ?? '',
      name: initialData?.name ?? '',
      type: initialData?.type,
      rule_type: initialData?.rule_type ?? 'FLAT',
      target: initialData?.target,
      discount_value: initialData?.discount_value ?? 0,
      max_discount: initialData?.max_discount ?? null,
      min_order_value: initialData?.min_order_value ?? null,
      usage_limit: initialData?.usage_limit ?? null,
      per_user_limit: initialData?.per_user_limit ?? 1,
      is_active: initialData?.is_active ?? true,
      start_at: initialData?.start_at ?? null,
      end_at: initialData?.end_at ?? null,
      allow_coupon_stacking: initialData?.allow_coupon_stacking ?? false,
      allow_loyalty_stacking: initialData?.allow_loyalty_stacking ?? false,
      product_ids: initialData?.product_ids ?? [],
      category_ids: initialData?.category_ids ?? [],
      quantity_tiers: initialData?.quantity_tiers ?? [],
    },
  });

  const watchTarget = form.watch('target');
  const watchRuleType = form.watch('rule_type');
  const isQuantityTierCoupon = watchRuleType === 'QUANTITY_TIER';
  const quantityTierError = form.formState.errors.quantity_tiers;

  const {
    fields: quantityTierFields,
    append: appendQuantityTier,
    remove: removeQuantityTier,
  } = useFieldArray({
    control: form.control,
    name: 'quantity_tiers',
  });

  const onSubmit = (data: CouponFormValues) => {
    const payload = {
      ...data,
      quantity_tiers:
        data.rule_type === 'QUANTITY_TIER'
          ? [...data.quantity_tiers]
              .sort((a, b) => a.min_quantity - b.min_quantity)
              .map((tier) => ({
                min_quantity: tier.min_quantity,
                discount_value: tier.discount_value,
                max_discount: tier.max_discount || null,
              }))
          : [],
      max_discount: data.max_discount || undefined,
      min_order_value: data.min_order_value || undefined,
      usage_limit: data.usage_limit || undefined,
      start_at: toApiDateTime(data.start_at),
      end_at: toApiDateTime(data.end_at),
    };

    if (mode === 'edit' && couponId) {
      updateCoupon.mutate(payload, {
        onSuccess: () => {
          toast.success('Coupon updated successfully');
          router.push('/coupons');
        },
        onError: (error) => {
          toast.error(error?.message || 'Failed to update coupon');
        },
      });
    } else {
      createCoupon.mutate(payload, {
        onSuccess: () => {
          toast.success('Coupon created successfully');
          router.push('/coupons');
        },
        onError: (error) => {
          toast.error(error?.message || 'Failed to create coupon');
        },
      });
    }
  };

  const handleBack = () => {
    setIsQuickActionOpen(false);
    router.back();
  };

  const handleDiscard = () => {
    form.reset();
    setIsQuickActionOpen(false);
  };

  const { canDiscard, requestDiscard, confirmationDialog } = useDiscardConfirmation(
    form.formState.isDirty,
    handleDiscard,
  );

  const handleQuickSubmit = () => {
    setIsQuickActionOpen(false);
    void form.handleSubmit(onSubmit)();
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="mx-auto w-full min-w-0 max-w-4xl space-y-6 pb-10"
    >
      {confirmationDialog}
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-full min-w-0 flex-col items-stretch gap-3 lg:flex-1">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="self-start justify-start gap-2 pl-0 has-[>svg]:pl-0"
          >
            <Link href="/coupons">
              <ChevronLeft className="h-4 w-4" />
              Back to coupons
            </Link>
          </Button>
          <h2 className="w-full min-w-0 truncate text-2xl font-semibold tracking-tight">
            {mode === 'create' ? 'Add Coupon' : 'Edit Coupon'}
          </h2>
        </div>
        <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <Button
            variant="outline"
            type="button"
            onClick={requestDiscard}
            disabled={!canDiscard || isSubmitting}
          >
            Discard
          </Button>
          <Button className="cursor-pointer sm:w-auto" type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {mode === 'create' ? 'Save Coupon' : 'Update Coupon'}
          </Button>
        </div>
      </div>

      <div className="grid min-w-0 gap-6">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>General Information</CardTitle>
            <CardDescription>Basic settings for your coupon.</CardDescription>
          </CardHeader>
          <CardContent className="min-w-0 space-y-5">
            <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
              <div className="min-w-0 space-y-2">
                <Label htmlFor="code">Coupon Code *</Label>
                <Input id="code" placeholder="e.g. SUMMER2024" {...form.register('code')} />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Unique code customers enter to get the discount. Auto-generated if empty.
                </p>
                {form.formState.errors.code && (
                  <p className="text-xs text-red-500">{form.formState.errors.code.message}</p>
                )}
              </div>
              <div className="min-w-0 space-y-2">
                <Label htmlFor="name">Friendly Name *</Label>
                <Input id="name" placeholder="e.g. Summer Sale 20%" {...form.register('name')} />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Internal identifier for easier management.
                </p>
                {form.formState.errors.name && (
                  <p className="text-xs text-red-500">{form.formState.errors.name.message}</p>
                )}
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
              <div className="min-w-0 space-y-2">
                <Label>Discount Rule</Label>
                <Controller
                  name="rule_type"
                  control={form.control}
                  render={({ field }) => (
                    <Select
                      onValueChange={(value) => {
                        field.onChange(value);
                        if (value === 'QUANTITY_TIER') {
                          form.setValue('type', 'PERCENTAGE');
                          form.setValue('target', 'PRODUCT');
                          if (quantityTierFields.length === 0) {
                            appendQuantityTier({
                              min_quantity: 1,
                              discount_value: 0,
                              max_discount: null,
                            });
                          }
                        }
                      }}
                      value={field.value}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select rule" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="FLAT">Flat discount</SelectItem>
                        <SelectItem value="QUANTITY_TIER">Product quantity tiers</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Use a single discount value or tiers based on selected product quantity.
                </p>
              </div>
              <div className="min-w-0 space-y-2">
                <Label>Type</Label>
                <Controller
                  name="type"
                  control={form.control}
                  render={({ field }) => (
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={isQuantityTierCoupon}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                        <SelectItem value="FIXED">Fixed Amount ($)</SelectItem>
                        <SelectItem value="FREE_SHIP">Free Shipping</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Quantity tiers use percentage discounts.
                </p>
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
              <div className="min-w-0 space-y-2">
                <Label htmlFor="discount_value">Discount Value</Label>
                <Input
                  id="discount_value"
                  type="number"
                  disabled={isQuantityTierCoupon}
                  {...form.register('discount_value', { valueAsNumber: true })}
                />
                <p className="text-[10px] text-muted-foreground mr-1">
                  {isQuantityTierCoupon
                    ? 'Tier rows below define the discount values.'
                    : 'Discount value (e.g. 20 for 20% or 50000 for $50).'}
                </p>
              </div>
              <div className="min-w-0 space-y-2">
                <Label>Target</Label>
                <Controller
                  name="target"
                  control={form.control}
                  render={({ field }) => (
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={isQuantityTierCoupon}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select target" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">All Products</SelectItem>
                        <SelectItem value="PRODUCT">Specific Products</SelectItem>
                        <SelectItem value="CATEGORY">Specific Categories</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Quantity tiers must target specific products.
                </p>
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
              <div className="min-w-0 space-y-2">
                <Label htmlFor="min_order_value">Min Order Value</Label>
                <Input
                  id="min_order_value"
                  type="number"
                  placeholder="0"
                  {...form.register('min_order_value', {
                    setValueAs: (value) => (value === '' || value == null ? null : Number(value)),
                  })}
                />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Minimum order amount required to use this coupon.
                </p>
              </div>
            </div>

            {watchTarget === 'PRODUCT' && (
              <div className="min-w-0 space-y-2">
                <Label>Select Products</Label>
                <Controller
                  name="product_ids"
                  control={form.control}
                  render={({ field }) => (
                    <ProductMultiSelect
                      value={field.value}
                      onChange={field.onChange}
                      selectedProducts={initialData?.selected_products}
                    />
                  )}
                />
                {form.formState.errors.product_ids && (
                  <p className="text-xs text-red-500">
                    {form.formState.errors.product_ids.message}
                  </p>
                )}
              </div>
            )}

            {watchTarget === 'CATEGORY' && (
              <div className="min-w-0 space-y-2">
                <Label>Select Categories</Label>
                <Controller
                  name="category_ids"
                  control={form.control}
                  render={({ field }) => (
                    <CategoryMultiSelect value={field.value} onChange={field.onChange} />
                  )}
                />
              </div>
            )}

            {isQuantityTierCoupon && (
              <div className="min-w-0 space-y-4 rounded-lg border border-border/70 p-4">
                <div>
                  <div>
                    <Label>Quantity Tiers</Label>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      Discount applies only when selected product quantity exactly matches a tier.
                    </p>
                  </div>
                </div>

                {quantityTierError && !Array.isArray(quantityTierError) && (
                  <p className="text-xs text-red-500">{quantityTierError.message}</p>
                )}

                <div className="space-y-3">
                  {quantityTierFields.map((field, index) => (
                    <div
                      key={field.id}
                      className="grid min-w-0 grid-cols-1 gap-3 rounded-md bg-surface-subtle p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
                    >
                      <div className="flex items-center justify-between border-b border-border/60 pb-2 md:hidden">
                        <span className="text-sm font-medium text-foreground">
                          Tier {index + 1}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => removeQuantityTier(index)}
                          disabled={quantityTierFields.length <= 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="min-w-0 space-y-2">
                        <Label htmlFor={`quantity_tiers.${index}.min_quantity`}>
                          Exact Quantity
                        </Label>
                        <Input
                          id={`quantity_tiers.${index}.min_quantity`}
                          type="number"
                          min={1}
                          {...form.register(`quantity_tiers.${index}.min_quantity`, {
                            valueAsNumber: true,
                          })}
                        />
                        {form.formState.errors.quantity_tiers?.[index]?.min_quantity && (
                          <p className="text-xs text-red-500">
                            {form.formState.errors.quantity_tiers[index]?.min_quantity?.message}
                          </p>
                        )}
                      </div>
                      <div className="min-w-0 space-y-2">
                        <Label htmlFor={`quantity_tiers.${index}.discount_value`}>Discount %</Label>
                        <Input
                          id={`quantity_tiers.${index}.discount_value`}
                          type="number"
                          min={0}
                          max={100}
                          step="0.01"
                          {...form.register(`quantity_tiers.${index}.discount_value`, {
                            valueAsNumber: true,
                          })}
                        />
                        {form.formState.errors.quantity_tiers?.[index]?.discount_value && (
                          <p className="text-xs text-red-500">
                            {form.formState.errors.quantity_tiers[index]?.discount_value?.message}
                          </p>
                        )}
                      </div>
                      <div className="min-w-0 space-y-2">
                        <Label htmlFor={`quantity_tiers.${index}.max_discount`}>Max Discount</Label>
                        <Input
                          id={`quantity_tiers.${index}.max_discount`}
                          type="number"
                          min={0}
                          placeholder="Unlimited"
                          {...form.register(`quantity_tiers.${index}.max_discount`, {
                            setValueAs: (value) =>
                              value === '' || value == null ? null : Number(value),
                          })}
                        />
                      </div>
                      <div className="hidden items-end md:flex">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-destructive"
                          onClick={() => removeQuantityTier(index)}
                          disabled={quantityTierFields.length <= 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() =>
                      appendQuantityTier({
                        min_quantity: quantityTierFields.length + 1,
                        discount_value: 0,
                        max_discount: null,
                      })
                    }
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add Tier
                  </Button>
                </div>

                <div className="grid min-w-0 gap-3 border-t border-border/70 pt-4 md:grid-cols-2">
                  <Controller
                    name="allow_coupon_stacking"
                    control={form.control}
                    render={({ field }) => (
                      <label className="flex cursor-pointer items-start gap-3 rounded-md border border-border/70 bg-background p-3 transition-colors hover:bg-muted/30">
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={(checked) => field.onChange(checked === true)}
                          className="mt-0.5"
                        />
                        <span>
                          <span className="block text-sm font-medium">
                            Allow additional coupon code
                          </span>
                          <span className="mt-1 block text-[10px] leading-relaxed text-muted-foreground">
                            Customers can apply another coupon code after this quantity discount.
                          </span>
                        </span>
                      </label>
                    )}
                  />
                  <Controller
                    name="allow_loyalty_stacking"
                    control={form.control}
                    render={({ field }) => (
                      <label className="flex cursor-pointer items-start gap-3 rounded-md border border-border/70 bg-background p-3 transition-colors hover:bg-muted/30">
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={(checked) => field.onChange(checked === true)}
                          className="mt-0.5"
                        />
                        <span>
                          <span className="block text-sm font-medium">Allow loyalty points</span>
                          <span className="mt-1 block text-[10px] leading-relaxed text-muted-foreground">
                            Customers can redeem loyalty points with this quantity discount.
                          </span>
                        </span>
                      </label>
                    )}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Limits & Validity</CardTitle>
            <CardDescription>Control how and when the coupon is used.</CardDescription>
          </CardHeader>
          <CardContent className="min-w-0 space-y-5">
            <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="min-w-0 space-y-2">
                <Label htmlFor="max_discount">Max Discount ($)</Label>
                <Input
                  id="max_discount"
                  type="number"
                  placeholder="Unlimited"
                  {...form.register('max_discount', {
                    setValueAs: (value) => (value === '' || value == null ? null : Number(value)),
                  })}
                />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Maximum discount amount (for percentage-based coupons).
                </p>
              </div>
              <div className="min-w-0 space-y-2">
                <Label htmlFor="usage_limit">Total Usage Limit</Label>
                <Input
                  id="usage_limit"
                  type="number"
                  placeholder="Unlimited"
                  {...form.register('usage_limit', {
                    setValueAs: (value) => (value === '' || value == null ? null : Number(value)),
                  })}
                />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Maximum number of times this coupon can be used globally.
                </p>
              </div>
              <div className="min-w-0 space-y-2">
                <Label htmlFor="per_user_limit">Per User Limit</Label>
                <Input
                  id="per_user_limit"
                  type="number"
                  {...form.register('per_user_limit', { valueAsNumber: true })}
                />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Maximum number of times each customer can use this coupon.
                </p>
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
              <div className="min-w-0 space-y-2">
                <Label htmlFor="start_at">Starts At</Label>
                <Controller
                  name="start_at"
                  control={form.control}
                  render={({ field }) => (
                    <DateTimePicker
                      id="start_at"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="yyyy-mm-dd hh:mm"
                    />
                  )}
                />
              </div>
              <div className="min-w-0 space-y-2">
                <Label htmlFor="end_at">Ends At</Label>
                <Controller
                  name="end_at"
                  control={form.control}
                  render={({ field }) => (
                    <DateTimePicker
                      id="end_at"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="yyyy-mm-dd hh:mm"
                    />
                  )}
                />
              </div>
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <input
                type="checkbox"
                id="is_active"
                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                {...form.register('is_active')}
              />
              <Label htmlFor="is_active" className="cursor-pointer">
                Coupon is active and ready to use
              </Label>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="fixed bottom-4 right-4 z-20 sm:hidden">
        <Popover open={isQuickActionOpen} onOpenChange={setIsQuickActionOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              size="icon-lg"
              className="h-12 w-12 rounded-full border border-border/60 shadow-lg"
              aria-label="Open quick actions"
            >
              <MoreHorizontal className="h-5 w-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" side="top" className="w-56 p-2">
            <div className="space-y-1">
              <Button
                type="button"
                variant="ghost"
                className="w-full justify-start"
                onClick={handleBack}
              >
                <ChevronLeft className="h-4 w-4" />
                Back
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full justify-start"
                onClick={requestDiscard}
                disabled={!canDiscard || isSubmitting}
              >
                <RotateCcw className="h-4 w-4" />
                Discard
              </Button>
              <Button
                type="button"
                className="w-full justify-start"
                disabled={isSubmitting}
                onClick={handleQuickSubmit}
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {mode === 'create' ? 'Save Coupon' : 'Update Coupon'}
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </form>
  );
}
