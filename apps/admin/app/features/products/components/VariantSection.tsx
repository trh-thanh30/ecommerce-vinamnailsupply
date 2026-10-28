'use client';

import { NativeTable } from '@/app/components/data-table/Table';
import { productKeys } from '@/app/features/products/api/product.api';
import {
  useCreateVariant,
  useRemoveVariant,
  useUpdateVariant,
} from '@/app/features/products/hooks/use-variants';
import { type VariantFormValues } from '@/app/schema/variant.schema';
import { type ProductVariant, useToast } from '@repo/shared';
import { Badge } from '@/app/components/Badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { cn } from '@repo/ui/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { Edit2, Loader2, Package, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { VariantModal } from './VariantModal';

interface VariantSectionProps {
  variants: VariantFormValues[];
  onChange: (variants: VariantFormValues[]) => void;
  readOnly?: boolean;
  productId?: string;
  warnBeforeFirstVariant?: boolean;
}

type VariantMutationResult = ProductVariant | { data?: ProductVariant };

export function VariantSection({
  variants,
  onChange,
  readOnly = false,
  productId,
  warnBeforeFirstVariant = false,
}: VariantSectionProps) {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [isPricingWarningOpen, setIsPricingWarningOpen] = useState<boolean>(false);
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

  const refreshProductVariants = () => {
    queryClient.invalidateQueries({ queryKey: productKeys.details() });
    if (productId) {
      queryClient.invalidateQueries({ queryKey: productKeys.detail(productId) });
    }
  };

  const unwrapVariant = (result: VariantMutationResult): ProductVariant => {
    const envelope = result as { data?: ProductVariant };
    return envelope.data ?? (result as ProductVariant);
  };

  const toFormVariant = (result: VariantMutationResult, fallback?: VariantFormValues) => {
    const variant = unwrapVariant(result);

    return {
      id: variant.id,
      name: variant.name,
      sku: variant.sku || '',
      barcode: variant.barcode || '',
      price: Number(variant.price),
      wholesale_price:
        variant.wholesale_price !== undefined && variant.wholesale_price !== null
          ? Number(variant.wholesale_price)
          : undefined,
      cost_price: variant.cost_price !== null ? Number(variant.cost_price) : undefined,
      weight: variant.weight !== null ? Number(variant.weight) : fallback?.weight,
      length: variant.length !== null ? Number(variant.length) : fallback?.length,
      width: variant.width !== null ? Number(variant.width) : fallback?.width,
      height: variant.height !== null ? Number(variant.height) : fallback?.height,
      options: variant.attributes
        ? Object.entries(variant.attributes).map(([name, value]) => ({ name, value }))
        : [],
      image_url: variant.image_url || '',
      is_active: variant.is_active,
      quantity: variant.quantity ?? fallback?.quantity ?? 0,
      min_quantity: variant.min_quantity ?? fallback?.min_quantity ?? 0,
      is_tracking: variant.is_tracking ?? fallback?.is_tracking ?? false,
    };
  };

  const handleAddVariant = async (data: VariantFormValues) => {
    if (isLive && productId) {
      try {
        if (editingIndex !== null) {
          const variant = variants[editingIndex];
          if (!variant) throw new Error('Variant not found');
          const variantId = variant.id;
          if (!variantId) throw new Error('Variant ID not found');

          const updatedVariant = await updateVariant.mutateAsync({
            id: variantId,
            payload: {
              ...data,
              product_id: productId,
            },
          });
          const newVariants = [...variants];
          newVariants[editingIndex] = toFormVariant(updatedVariant, data);
          onChange(newVariants);
          toast.success('Variant updated successfully');
        } else {
          const createdVariant = await createVariant.mutateAsync({
            ...data,
            product_id: productId,
          });
          onChange([...variants, toFormVariant(createdVariant, data)]);
          toast.success('Variant created successfully');
        }
        refreshProductVariants();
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

  const openAddVariantModal = () => {
    setEditingIndex(null);
    setIsModalOpen(true);
  };

  const handleAddVariantClick = () => {
    if (variants.length === 0 && warnBeforeFirstVariant) {
      setIsPricingWarningOpen(true);
      return;
    }

    openAddVariantModal();
  };

  const handleDeleteVariant = async (index: number) => {
    if (isLive && productId) {
      const variant = variants[index];
      if (!variant) return;
      const variantId = variant.id;
      if (!variantId) return;

      try {
        await removeVariant.mutateAsync(variantId);
        onChange(variants.filter((_, i) => i !== index));
        toast.success('Variant deleted successfully');
        refreshProductVariants();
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

  return (
    <>
      <Card className="min-w-0">
        <CardHeader className="flex flex-col gap-3 pb-2 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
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
              className="w-full sm:w-auto"
              onClick={handleAddVariantClick}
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
              <p className="text-sm text-center">No variants added yet.</p>
              {showActions && (
                <p className="text-xs text-center">
                  Add variants to manage different versions of this product.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-3 md:hidden">
                {variants.map((v, i) => (
                  <div
                    key={v.id || i}
                    className="rounded-xl border border-border/70 bg-background p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">{v.name}</p>
                        <p className="mt-1 text-[11px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                          {v.sku}
                        </p>
                      </div>
                      {showActions && (
                        <div className="flex shrink-0 items-center gap-1">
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
                        </div>
                      )}
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="rounded-lg bg-surface-subtle px-3 py-2">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          Price
                        </p>
                        <p className="mt-1 text-sm font-bold text-primary">${v.price.toFixed(2)}</p>
                      </div>
                      <div className="rounded-lg bg-surface-subtle px-3 py-2">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          Stock
                        </p>
                        <p
                          className={cn(
                            'mt-1 text-sm font-bold',
                            (v.quantity ?? 0) <= (v.min_quantity ?? 0) && 'text-red-500',
                          )}
                        >
                          {v.quantity}
                        </p>
                      </div>
                      <div className="rounded-lg bg-surface-subtle px-3 py-2">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          Ship
                        </p>
                        <p className="mt-1 text-xs font-medium text-foreground">
                          {v.weight ? `${v.weight}kg` : 'Product default'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 rounded-lg border border-dashed border-border/70 px-3 py-2">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                        Wholesale
                      </p>
                      <p className="mt-1 text-xs font-medium text-foreground">
                        {v.wholesale_price !== undefined && v.wholesale_price !== null
                          ? `$${v.wholesale_price.toFixed(2)}`
                          : '—'}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1">
                      {v.options?.map((opt, oi) => (
                        <Badge key={oi} variant="secondary" className="text-[10px] py-0 h-4">
                          {opt.name}: {opt.value}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden overflow-hidden rounded-md border md:block">
                <NativeTable className="w-full text-sm">
                  <thead className="bg-background">
                    <tr>
                      <th className="px-4 py-2 text-left font-medium">Variant</th>
                      <th className="px-4 py-2 text-left font-medium">SKU</th>
                      <th className="px-4 py-2 text-left font-medium">Price</th>
                      <th className="px-4 py-2 text-left font-medium">Wholesale</th>
                      <th className="px-4 py-2 text-left font-medium">Shipping</th>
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
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {v.weight ? `${v.weight}kg` : 'Default'}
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
                </NativeTable>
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
      <ConfirmDialog
        open={isPricingWarningOpen}
        onOpenChange={setIsPricingWarningOpen}
        title="Variant pricing will take over"
        description="You have already entered product-level pricing. After adding variants, those product prices will not be active for customers; each variant price will be used instead."
        confirmText="Add Variant"
        cancelText="Keep Product Pricing"
        variant="default"
        onConfirm={openAddVariantModal}
      />
    </>
  );
}
