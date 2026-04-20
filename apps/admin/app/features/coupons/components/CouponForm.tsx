'use client';

import { CategoryMultiSelect } from '@/app/features/categories/components/CategoryMultiSelect';
import { ProductMultiSelect } from './ProductMultiSelect';
import { useCreateCoupon, useUpdateCoupon } from '@/app/features/coupons/hooks/use-coupons';
import { couponSchema, type CouponFormValues } from '@/app/schema/coupon.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { ChevronLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';

interface CouponFormProps {
  couponId?: string;
  initialData?: Partial<CouponFormValues>;
  mode?: 'create' | 'edit';
}

export function CouponForm({ couponId, initialData, mode = 'create' }: CouponFormProps) {
  const router = useRouter();
  const toast = useToast();
  const createCoupon = useCreateCoupon();
  const updateCoupon = useUpdateCoupon(couponId ?? '');

  const isSubmitting = createCoupon.isPending || updateCoupon.isPending;

  const form = useForm<CouponFormValues>({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      code: initialData?.code ?? '',
      name: initialData?.name ?? '',
      type: initialData?.type,
      target: initialData?.target,
      discount_value: initialData?.discount_value ?? 0,
      max_discount: initialData?.max_discount ?? null,
      min_order_value: initialData?.min_order_value ?? null,
      usage_limit: initialData?.usage_limit ?? null,
      per_user_limit: initialData?.per_user_limit ?? 1,
      is_active: initialData?.is_active ?? true,
      start_at: initialData?.start_at ?? null,
      end_at: initialData?.end_at ?? null,
      product_ids: initialData?.product_ids ?? [],
      category_ids: initialData?.category_ids ?? [],
    },
  });

  const watchTarget = form.watch('target');

  const onSubmit = (data: CouponFormValues) => {
    const payload = {
      ...data,
      max_discount: data.max_discount || undefined,
      min_order_value: data.min_order_value || undefined,
      usage_limit: data.usage_limit || undefined,
      start_at: data.start_at || undefined,
      end_at: data.end_at || undefined,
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

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-4xl mx-auto pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Link href="/coupons">
            <Button variant="outline" size="icon" className="h-8 w-8" type="button">
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h2 className="text-2xl font-semibold tracking-tight">
            {mode === 'create' ? 'Add Coupon' : 'Edit Coupon'}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="flex-1 cursor-pointer sm:flex-none"
            type="button"
            onClick={() => router.push('/coupons')}
          >
            Discard
          </Button>
          <Button
            className="flex-1 cursor-pointer sm:flex-none"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {mode === 'create' ? 'Save Coupon' : 'Update Coupon'}
          </Button>
        </div>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>General Information</CardTitle>
            <CardDescription>Basic settings for your coupon.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="code">Coupon Code *</Label>
                <Input id="code" placeholder="e.g. SUMMER2024" {...form.register('code')} />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Unique code customers enter to get the discount. Auto-generated if empty.
                </p>
                {form.formState.errors.code && (
                  <p className="text-xs text-red-500">{form.formState.errors.code.message}</p>
                )}
              </div>
              <div className="space-y-2">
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Controller
                  name="type"
                  control={form.control}
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                  Choose discount type: percentage, fixed amount, or free shipping.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="discount_value">Discount Value</Label>
                <Input id="discount_value" type="number" {...form.register('discount_value')} />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Discount value (e.g. 20 for 20% or 50000 for $50).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Target</Label>
                <Controller
                  name="target"
                  control={form.control}
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                  Specify if this applies to all products or specific ones.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="min_order_value">Min Order Value</Label>
                <Input
                  id="min_order_value"
                  type="number"
                  placeholder="0"
                  {...form.register('min_order_value')}
                />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Minimum order amount required to use this coupon.
                </p>
              </div>
            </div>

            {watchTarget === 'PRODUCT' && (
              <div className="space-y-2">
                <Label>Select Products</Label>
                <Controller
                  name="product_ids"
                  control={form.control}
                  render={({ field }) => (
                    <ProductMultiSelect value={field.value} onChange={field.onChange} />
                  )}
                />
              </div>
            )}

            {watchTarget === 'CATEGORY' && (
              <div className="space-y-2">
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
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Limits & Validity</CardTitle>
            <CardDescription>Control how and when the coupon is used.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="max_discount">Max Discount ($)</Label>
                <Input
                  id="max_discount"
                  type="number"
                  placeholder="Unlimited"
                  {...form.register('max_discount')}
                />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Maximum discount amount (for percentage-based coupons).
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="usage_limit">Total Usage Limit</Label>
                <Input
                  id="usage_limit"
                  type="number"
                  placeholder="Unlimited"
                  {...form.register('usage_limit')}
                />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Maximum number of times this coupon can be used globally.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="per_user_limit">Per User Limit</Label>
                <Input id="per_user_limit" type="number" {...form.register('per_user_limit')} />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Maximum number of times each customer can use this coupon.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start_at">Starts At</Label>
                <Input id="start_at" type="datetime-local" {...form.register('start_at')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end_at">Ends At</Label>
                <Input id="end_at" type="datetime-local" {...form.register('end_at')} />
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
    </form>
  );
}
