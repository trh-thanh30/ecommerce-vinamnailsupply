'use client';

import { useProduct } from '@/app/features/products/hooks/use-products';
import { ProductFormView } from '@/app/views/products/ProductFormView';
import { mapProductToFormValues } from '@/app/views/products/utils/map-product-to-form-values';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Skeleton } from '@repo/ui/skeleton';

interface EditProductModalProps {
  open: boolean;
  productId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function EditProductModal({ open, productId, onOpenChange }: EditProductModalProps) {
  const { data: product, isLoading } = useProduct(productId ?? '');
  const formId = 'edit-product-modal-form';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-6xl sm:rounded-lg">
        <DialogHeader className="shrink-0 border-b bg-background px-5 pb-4 pt-6 pr-12 text-left">
          <DialogTitle className="line-clamp-2 text-base font-semibold leading-6">
            Edit Product
          </DialogTitle>
          <DialogDescription className="line-clamp-2">
            {product?.name ?? 'Loading product details'}
          </DialogDescription>
        </DialogHeader>
        {isLoading || !product ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
            <div className="mx-auto w-full max-w-6xl space-y-4">
              <div className="flex items-center justify-between gap-4">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-10 w-32" />
              </div>
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                  <Skeleton className="h-56 w-full rounded-xl" />
                  <Skeleton className="h-44 w-full rounded-xl" />
                </div>
                <Skeleton className="h-80 w-full rounded-xl" />
              </div>
            </div>
          </div>
        ) : (
          <ProductFormView
            key={product.id}
            productId={product.id}
            initialData={mapProductToFormValues(product)}
            mode="details"
            formId={formId}
            actionsPlacement="footer"
            className="min-h-0 flex-1 overflow-y-auto px-4 py-5 pb-5 sm:px-6"
            showBackButton={false}
            showHeaderTitle={false}
            showMobileQuickActions={false}
            onSuccess={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
