'use client';

import { useCreateTaxCategory } from '@/app/features/tax-categories/hooks/use-tax-categories';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@repo/shared';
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
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const taxCategorySchema = z.object({
  code: z.string().trim().min(1, 'Code is required').max(40, 'Code is too long'),
  name: z.string().trim().min(1, 'Name is required').max(80, 'Name is too long'),
  description: z.string().trim().max(300, 'Description is too long').optional(),
  rate: z.coerce.number().min(0, 'Minimum is 0').max(100, 'Maximum is 100'),
  is_default: z.boolean().optional(),
});

type TaxCategoryFormValues = z.infer<typeof taxCategorySchema>;

interface CreateTaxCategoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (taxCategoryId: string) => void;
}

export function CreateTaxCategoryModal({
  open,
  onOpenChange,
  onSuccess,
}: CreateTaxCategoryModalProps) {
  const toast = useToast();
  const createTaxCategory = useCreateTaxCategory();

  const form = useForm<TaxCategoryFormValues>({
    resolver: zodResolver(taxCategorySchema),
    defaultValues: {
      code: '',
      name: '',
      description: '',
      rate: 20,
      is_default: false,
    },
  });

  const handleCreate = async (data: TaxCategoryFormValues) => {
    try {
      const taxCategory = await createTaxCategory.mutateAsync({
        code: data.code,
        name: data.name,
        description: data.description,
        rate: data.rate,
        is_default: data.is_default,
        is_active: true,
      });

      toast.success('Tax category created successfully');
      onSuccess?.(taxCategory.id);
      onOpenChange(false);
      form.reset();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create tax category');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-130">
        <DialogHeader>
          <DialogTitle>Create Tax Category</DialogTitle>
          <DialogDescription>
            Add a VAT category that can be assigned to products.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-4 pt-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="tax-code">Code *</Label>
              <Input id="tax-code" placeholder="STANDARD" {...form.register('code')} />
              {form.formState.errors.code && (
                <p className="text-xs text-red-500">{form.formState.errors.code.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="tax-rate">Rate (%) *</Label>
              <Input
                id="tax-rate"
                type="number"
                min={0}
                max={100}
                step="0.01"
                {...form.register('rate', { valueAsNumber: true })}
              />
              {form.formState.errors.rate && (
                <p className="text-xs text-red-500">{form.formState.errors.rate.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="tax-name">Name *</Label>
            <Input id="tax-name" placeholder="Standard VAT" {...form.register('name')} />
            {form.formState.errors.name && (
              <p className="text-xs text-red-500">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="tax-description">Description</Label>
            <Input
              id="tax-description"
              placeholder="Optional description..."
              {...form.register('description')}
            />
            {form.formState.errors.description && (
              <p className="text-xs text-red-500">{form.formState.errors.description.message}</p>
            )}
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4" {...form.register('is_default')} />
            Use as default for new products
          </label>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createTaxCategory.isPending}>
              {createTaxCategory.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
