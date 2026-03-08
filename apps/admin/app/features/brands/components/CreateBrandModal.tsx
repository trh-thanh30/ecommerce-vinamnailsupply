'use client';

import { useCreateBrand } from '@/app/features/brands/hooks/use-brands';
import { brandSchema, type BrandFormData } from '@/app/schema/brand.schema';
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
import dynamic from 'next/dynamic';
import { Controller, useForm } from 'react-hook-form';

const RichTextEditor = dynamic(() => import('@repo/ui/editor').then((mod) => mod.RichTextEditor), {
  ssr: false,
  loading: () => <div className="h-24 w-full animate-pulse bg-muted rounded-md" />,
});

interface CreateBrandModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (brandId: string) => void;
}

export function CreateBrandModal({ open, onOpenChange, onSuccess }: CreateBrandModalProps) {
  const toast = useToast();
  const createBrand = useCreateBrand();

  const form = useForm<BrandFormData>({
    resolver: zodResolver(brandSchema),
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      status: 'ACTIVE',
    },
  });

  const handleCreate = async (data: BrandFormData) => {
    try {
      const newBrand = await createBrand.mutateAsync(data);
      toast.success('Brand created successfully');
      onSuccess?.(newBrand.id);
      onOpenChange(false);
      form.reset();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create brand');
      console.error('Failed to create brand:', error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-150">
        <DialogHeader>
          <DialogTitle>Create Brand</DialogTitle>
          <DialogDescription>Add a new brand to associate with your products.</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="brand-name">Brand Name *</Label>
            <Input id="brand-name" placeholder="e.g. Nike" {...form.register('name')} />
            {form.formState.errors.name && (
              <p className="text-xs text-red-500">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="brand-description">Description</Label>
            <Controller
              name="description"
              control={form.control}
              render={({ field }) => (
                <RichTextEditor
                  value={field.value || ''}
                  onChange={field.onChange}
                  placeholder="Optional description..."
                  minHeight={120}
                />
              )}
            />
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createBrand.isPending}>
              {createBrand.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
