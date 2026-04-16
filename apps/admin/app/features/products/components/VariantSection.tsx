'use client';

import { productKeys } from '@/app/features/products/api/product.api';
import {
  useCreateVariant,
  useRemoveVariant,
  useUpdateVariant,
} from '@/app/features/products/hooks/use-variants';
import { type VariantFormValues } from '@/app/schema/variant.schema';
import { useToast } from '@repo/shared';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { useQueryClient } from '@tanstack/react-query';
import { Edit2, Loader2, Package, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { VariantModal } from './VariantModal';

interface VariantSectionProps {
  variants: VariantFormValues[];
  onChange: (variants: VariantFormValues[]) => void;
  readOnly?: boolean;
  productId?: string;
}

export function VariantSection({
  variants,
  onChange,
  readOnly = false,
  productId,
}: VariantSectionProps) {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [deletingIndex, setDeletingIndex] = useState<number | null>(null);
  const toast = useToast();
  const queryClient = useQueryClient();

  // "Live" mode means we are not in initial product creation
  // and we want to allow immediate variant management.
  const isLive = !!productId;

  const createVariant = useCreateVariant();
  const updateVariant = useUpdateVariant();
  const removeVariant = useRemoveVariant();

  const handleAddVariant = async (data: VariantFormValues) => {
    if (isLive && productId) {
      try {
        if (editingIndex !== null) {
          const variant = variants[editingIndex];
          if (!variant) throw new Error('Variant not found');
          const variantId = variant.id;
          if (!variantId) throw new Error('Variant ID not found');

          await updateVariant.mutateAsync({
            id: variantId,
            payload: {
              ...data,
              product_id: productId,
            },
          });
          toast.success('Variant updated successfully');
        } else {
          await createVariant.mutateAsync({
            ...data,
            product_id: productId,
          });
          toast.success('Variant created successfully');
        }
        // Refresh product data to get the updated variants list
        queryClient.invalidateQueries({ queryKey: productKeys.detail(productId) });
        setEditingIndex(null);
        setIsModalOpen(false);
      } catch (error) {
        const err = error as Error;
        toast.error(err.message || 'Failed to save variant');
      }
      return;
    }

    // Default behavior for Create/Edit product modes (updating form state)
    if (editingIndex !== null) {
      const newVariants = [...variants];
      newVariants[editingIndex] = data;
      onChange(newVariants);
      setEditingIndex(null);
    } else {
      onChange([...variants, data]);
    }
    setIsModalOpen(false);
  };

  const handleEditVariant = (index: number) => {
    setEditingIndex(index);
    setIsModalOpen(true);
  };

  const handleDeleteVariant = async (index: number) => {
    if (isLive && productId) {
      const variant = variants[index];
      if (!variant) return;
      const variantId = variant.id;
      if (!variantId) return;

      try {
        await removeVariant.mutateAsync(variantId);
        toast.success('Variant deleted successfully');
        queryClient.invalidateQueries({ queryKey: productKeys.detail(productId) });
      } catch (error) {
        const err = error as Error;
        toast.error(err.message || 'Failed to delete variant');
      }
      return;
    }

    const newVariants = [...variants];
    newVariants.splice(index, 1);
    onChange(newVariants);
  };

  const showActions = !readOnly || isLive;
  const isPending = createVariant.isPending || updateVariant.isPending;

  console.log(variants);

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div className="space-y-1">
            <CardTitle>Variants</CardTitle>
            <CardDescription>
              Different versions of your product like size or color.
            </CardDescription>
          </div>
          {showActions && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingIndex(null);
                setIsModalOpen(true);
              }}
              disabled={isPending}
            >
              <Plus className="h-4 w-4 mr-2" /> Add Variant
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {variants.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 border-2 border-dashed rounded-lg text-muted-foreground">
              <Package className="h-8 w-8 mb-2 opacity-50" />
              <p className="text-sm">No variants added yet.</p>
              {showActions && (
                <p className="text-xs">
                  Add variants to manage different versions of this product.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="border rounded-md overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-muted">
                    <tr>
                      <th className="px-4 py-2 text-left font-medium">Variant</th>
                      <th className="px-4 py-2 text-left font-medium">SKU</th>
                      <th className="px-4 py-2 text-left font-medium">Price</th>
                      <th className="px-4 py-2 text-left font-medium">Wholesale</th>
                      <th className="px-4 py-2 text-left font-medium">Stock</th>
                      {showActions && <th className="px-4 py-2 text-right font-medium">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {variants.map((v, i) => (
                      <tr key={v.id || i} className="hover:bg-muted/50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-medium">{v.name}</div>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {v.options?.map((opt, oi) => (
                              <Badge key={oi} variant="secondary" className="text-[10px] py-0 h-4">
                                {opt.name}: {opt.value}
                              </Badge>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground font-mono text-xs">
                          {v.sku}
                        </td>
                        <td className="px-4 py-3 font-medium text-primary">
                          ${v.price.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {v.wholesale_price !== undefined && v.wholesale_price !== null
                            ? `$${v.wholesale_price.toFixed(2)}`
                            : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={
                              (v.quantity ?? 0) <= (v.min_quantity ?? 0)
                                ? 'text-red-500 font-medium'
                                : ''
                            }
                          >
                            {v.quantity}
                          </span>
                        </td>
                        {showActions && (
                          <td className="px-4 py-3 text-right space-x-1">
                            <Button
                              className="cursor-pointer"
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => handleEditVariant(i)}
                              disabled={isPending}
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              className="cursor-pointer"
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => {
                                setDeletingIndex(i);
                                setIsDeleteModalOpen(true);
                              }}
                              disabled={isPending || removeVariant.isPending}
                            >
                              {removeVariant.isPending && deletingIndex === i ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5 text-red-500" />
                              )}
                            </Button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      <VariantModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onSubmit={handleAddVariant}
        initialData={editingIndex !== null ? variants[editingIndex] : undefined}
        title={editingIndex !== null ? 'Edit Variant' : 'Add Variant'}
        isSubmitting={isPending}
      />
      <ConfirmDialog
        open={isDeleteModalOpen}
        onOpenChange={(open) => {
          setIsDeleteModalOpen(open);
          if (!open) setDeletingIndex(null);
        }}
        title="Delete Variant"
        description={
          <>
            Are you sure you want to delete variant{' '}
            <strong>{deletingIndex !== null ? (variants[deletingIndex]?.name ?? '') : ''}</strong>?
            This action cannot be undone.
          </>
        }
        onConfirm={async () => {
          if (deletingIndex !== null) {
            await handleDeleteVariant(deletingIndex);
            setDeletingIndex(null);
            setIsDeleteModalOpen(false);
          }
        }}
        confirmText="Delete"
      />
    </>
  );
}
