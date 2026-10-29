'use client';

import { DesktopTableActions } from '@/app/components/data-table/DesktopTableActions';
import type { Product } from '@/app/features/products/api/product.api';
import { Edit, Trash2 } from 'lucide-react';

export function ProductTableActions({
  product,
  onDelete,
}: {
  product: Product;
  onDelete: () => void;
}) {
  return (
    <DesktopTableActions
      label={`Actions for ${product.name}`}
      actions={[
        {
          label: 'Edit product',
          href: `/products/details/${product.slug}`,
          icon: <Edit className="size-4" />,
        },
        {
          label: 'Delete product',
          icon: <Trash2 className="size-4" />,
          destructive: true,
          onSelect: onDelete,
          confirm: {
            title: 'Delete Product',
            description: (
              <>
                Are you sure you want to delete the product &quot;<strong>{product.name}</strong>
                &quot;? This action cannot be undone.
              </>
            ),
            confirmText: 'Delete Product',
          },
        },
      ]}
    />
  );
}
