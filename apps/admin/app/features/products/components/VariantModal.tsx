'use client';

import { useFormSave } from '@/app/hooks/use-form-save';

import { variantSchema, type VariantFormValues } from '@/app/schema/variant.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { cn } from '@repo/ui/lib/utils';
import { NumericInput } from '@repo/ui/numeric-input';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';

interface VariantModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: VariantFormValues) => void;
  initialData?: Partial<VariantFormValues>;
  title?: string;
  isSubmitting?: boolean;
}

export function VariantModal({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  title = 'Add Variant',
  isSubmitting = false,
}: VariantModalProps) {
  const form = useForm<VariantFormValues>({
    resolver: zodResolver(variantSchema),
    defaultValues: {
      name: '',
      sku: '',
      price: 0,
      wholesale_price: undefined,
      cost_price: undefined,
      weight: undefined,
      length: undefined,
      width: undefined,
      height: undefined,
      options: [{ name: '', value: '' }],
      is_active: true,
      quantity: 0,
      min_quantity: 0,
      is_tracking: false,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'options',
  });

  useEffect(() => {
    if (open && initialData) {
      form.reset({
        name: initialData.name || '',
        sku: initialData.sku || '',
        price: initialData.price || 0,
        wholesale_price: initialData.wholesale_price,
        cost_price: initialData.cost_price,
        weight: initialData.weight,
        length: initialData.length,
        width: initialData.width,
        height: initialData.height,
        options: initialData.options?.length ? initialData.options : [{ name: '', value: '' }],
        is_active: initialData.is_active ?? true,
        is_tracking: initialData.is_tracking ?? false,
        quantity: initialData.quantity ?? 0,
        min_quantity: initialData.min_quantity ?? 0,
      });
    } else if (open) {
      form.reset({
        name: '',
        sku: '',
        price: 0,
        wholesale_price: undefined,
        cost_price: undefined,
        weight: undefined,
        length: undefined,
        width: undefined,
        height: undefined,
        options: [{ name: '', value: '' }],
        is_active: true,
        is_tracking: false,
        quantity: 0,
        min_quantity: 0,
      });
    }
  }, [open, initialData, form]);

  const isTracking = form.watch('is_tracking');

  // Strip empty option rows before submitting
  const handleSubmit = (data: VariantFormValues) => {
    const cleanedData: VariantFormValues = {
      ...data,
      options: (data.options ?? []).filter(
        (opt) => opt.name.trim() !== '' || opt.value.trim() !== '',
      ),
    };
    onSubmit(cleanedData);
  };
  const handleSave = useFormSave(
    form.formState.isDirty,
    isSubmitting,
    form.handleSubmit(handleSubmit),
    initialData ? 'edit' : 'create',
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-dvh max-h-dvh w-screen max-w-none overflow-y-auto rounded-none px-4 pb-6 pt-5 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-3xl sm:rounded-lg sm:px-6">
        <form
          onSubmit={(e) => {
            e.stopPropagation();
            void handleSave(e);
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>Only Variant Name and Price are required.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* Row 1: Name + SKU */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="v_name">Variant Name *</Label>
                <Input
                  id="v_name"
                  placeholder="e.g. Red - XL"
                  {...form.register('name')}
                  aria-invalid={!!form.formState.errors.name}
                />
                {form.formState.errors.name && (
                  <p className="text-xs text-red-500">{form.formState.errors.name.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="v_sku">
                  SKU{' '}
                  <span className="text-[10px] text-muted-foreground font-normal">
                    (auto-generated if empty)
                  </span>
                </Label>
                <Input id="v_sku" placeholder="SKU-123" {...form.register('sku')} />
              </div>
            </div>

            {/* Row 2: Price + Wholesale + Cost Price */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="v_price">Price *</Label>
                <Controller
                  name="price"
                  control={form.control}
                  render={({ field }) => (
                    <NumericInput
                      id="v_price"
                      prefix="$"
                      allowDecimals
                      useGrouping={false}
                      value={field.value}
                      onValueChange={field.onChange}
                    />
                  )}
                />
                {form.formState.errors.price && (
                  <p className="text-xs text-red-500">{form.formState.errors.price.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="v_wholesale_price">
                  Wholesale Price{' '}
                  <span className="text-[10px] text-muted-foreground font-normal">(optional)</span>
                </Label>
                <Controller
                  name="wholesale_price"
                  control={form.control}
                  render={({ field }) => (
                    <NumericInput
                      id="v_wholesale_price"
                      prefix="$"
                      allowDecimals
                      useGrouping={false}
                      emptyValue={0}
                      value={field.value}
                      onValueChange={field.onChange}
                    />
                  )}
                />
                <p className="text-xs text-muted-foreground">
                  Leave blank to inherit the product Salon price. Customers always receive the lower
                  valid price.
                </p>
                {form.formState.errors.wholesale_price && (
                  <p className="text-xs text-red-500">
                    {form.formState.errors.wholesale_price.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="v_cost_price">
                  Cost Price{' '}
                  <span className="text-[10px] text-muted-foreground font-normal">(optional)</span>
                </Label>
                <Controller
                  name="cost_price"
                  control={form.control}
                  render={({ field }) => (
                    <NumericInput
                      id="v_cost_price"
                      prefix="$"
                      allowDecimals
                      useGrouping={false}
                      value={field.value}
                      onValueChange={field.onChange}
                    />
                  )}
                />
              </div>
            </div>

            {/* Row 3: Active status */}
            <div className="space-y-3 rounded-md border p-3">
              <div>
                <Label>Shipping Overrides</Label>
                <p className="text-[10px] text-muted-foreground">
                  Optional. Leave empty to use the parent product parcel data.
                </p>
              </div>
              <div className="grid md:grid-cols-2 gap-4 grid-cols-1">
                <div className="space-y-2">
                  <Label htmlFor="v_weight">Weight</Label>
                  <Controller
                    name="weight"
                    control={form.control}
                    render={({ field }) => (
                      <NumericInput
                        id="v_weight"
                        suffix="kg"
                        allowDecimals
                        useGrouping={false}
                        value={field.value}
                        onValueChange={field.onChange}
                      />
                    )}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="v_length">Length</Label>
                  <Controller
                    name="length"
                    control={form.control}
                    render={({ field }) => (
                      <NumericInput
                        id="v_length"
                        suffix="cm"
                        allowDecimals
                        useGrouping={false}
                        value={field.value}
                        onValueChange={field.onChange}
                      />
                    )}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="v_width">Width</Label>
                  <Controller
                    name="width"
                    control={form.control}
                    render={({ field }) => (
                      <NumericInput
                        id="v_width"
                        suffix="cm"
                        allowDecimals
                        useGrouping={false}
                        value={field.value}
                        onValueChange={field.onChange}
                      />
                    )}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="v_height">Height</Label>
                  <Controller
                    name="height"
                    control={form.control}
                    render={({ field }) => (
                      <NumericInput
                        id="v_height"
                        suffix="cm"
                        allowDecimals
                        useGrouping={false}
                        value={field.value}
                        onValueChange={field.onChange}
                      />
                    )}
                  />
                </div>
              </div>
            </div>

            {/* Row 4: Active status */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="v_is_active"
                className="h-4 w-4 rounded border-gray-300"
                {...form.register('is_active')}
              />
              <Label htmlFor="v_is_active" className="cursor-pointer">
                Active
              </Label>
            </div>

            {/* Options */}
            <div className="space-y-3">
              <div>
                <Label>Options</Label>
                <p className="text-[10px] text-muted-foreground">
                  Optional — e.g. Color: Red, Size: L. Leave all empty to skip.
                </p>
              </div>
              <div className="space-y-2">
                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-center"
                  >
                    <div className="min-w-0">
                      <Input
                        placeholder="Name (e.g. Color)"
                        {...form.register(`options.${index}.name` as const)}
                      />
                    </div>
                    <div className="min-w-0">
                      <Input
                        placeholder="Value (e.g. Red)"
                        {...form.register(`options.${index}.value` as const)}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="justify-self-end sm:justify-self-auto"
                      onClick={() => remove(index)}
                      disabled={fields.length === 1}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2 w-full sm:w-auto"
                  onClick={() => append({ name: '', value: '' })}
                >
                  <Plus className="h-4 w-4 mr-2" /> Add Option
                </Button>
              </div>
            </div>

            {/* Inventory tracking */}
            <div className="pt-4 border-t space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="v_is_tracking">Track Inventory</Label>
                  <p className="text-[10px] text-muted-foreground">
                    Monitor stock levels for this variant.
                  </p>
                </div>
                <input
                  type="checkbox"
                  id="v_is_tracking"
                  className="h-4 w-4 rounded border-gray-300"
                  {...form.register('is_tracking')}
                />
              </div>

              <div className={cn('grid grid-cols-1 gap-4', isTracking && 'sm:grid-cols-2')}>
                <div className="space-y-2">
                  <Label htmlFor="v_quantity">Stock Quantity</Label>
                  <Controller
                    name="quantity"
                    control={form.control}
                    render={({ field }) => (
                      <NumericInput
                        id="v_quantity"
                        value={field.value}
                        onValueChange={field.onChange}
                      />
                    )}
                  />
                  {form.formState.errors.quantity && (
                    <p className="text-xs text-red-500">{form.formState.errors.quantity.message}</p>
                  )}
                </div>

                {isTracking && (
                  <div className="space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
                    <Label htmlFor="v_min_quantity">Low Stock Threshold</Label>
                    <Controller
                      name="min_quantity"
                      control={form.control}
                      render={({ field }) => (
                        <NumericInput
                          id="v_min_quantity"
                          value={field.value}
                          onValueChange={field.onChange}
                        />
                      )}
                    />
                    {form.formState.errors.min_quantity && (
                      <p className="text-xs text-red-500">
                        {form.formState.errors.min_quantity.message}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Variant
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
