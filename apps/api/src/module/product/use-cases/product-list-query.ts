import { Prisma, product_status } from '@prisma/client';
import { ProductRepository } from '../repositories/product.repository';
import {
  ProductPricingUser,
  canAccessInactiveProducts,
} from './product-business-rules';

export async function resolveProductListWhere(
  repository: Pick<ProductRepository, 'findAllDescendantCategoryIds'>,
  where: Record<string, unknown>,
  currentUser?: ProductPricingUser | null,
): Promise<Prisma.ProductWhereInput> {
  const canFilterStatus = canAccessInactiveProducts(currentUser);
  const {
    has_brand,
    in_stock_only,
    on_sale,
    include_descendants,
    tag_name,
    ...baseWhere
  } = where;

  let expandedWhere = { ...baseWhere };
  if (
    typeof baseWhere.category_id === 'string' &&
    include_descendants !== false
  ) {
    const allCategoryIds = await repository.findAllDescendantCategoryIds(
      baseWhere.category_id,
    );
    expandedWhere = {
      ...baseWhere,
      category_id: { in: allCategoryIds },
    };
  }

  const { AND: existingAnd, ...whereWithoutAnd } = expandedWhere;
  const andConditions = [
    ...(Array.isArray(existingAnd)
      ? existingAnd
      : existingAnd
        ? [existingAnd]
        : []),
    ...(in_stock_only
      ? [
          {
            OR: [
              { quantity: { gt: 0 } },
              {
                variants: {
                  some: {
                    is_deleted: false,
                    quantity: { gt: 0 },
                  },
                },
              },
            ],
          },
        ]
      : []),
    ...(has_brand ? [{ brand_id: { not: null } }] : []),
    ...(on_sale ? [{ sale_price: { not: null } }] : []),
    ...(typeof tag_name === 'string' && tag_name.trim()
      ? [
          {
            tags: {
              some: {
                name: { equals: tag_name.trim(), mode: 'insensitive' as const },
              },
            },
          },
        ]
      : []),
  ];

  const statusFilter =
    canFilterStatus && baseWhere.status
      ? { status: baseWhere.status as product_status }
      : canFilterStatus
        ? {}
        : { status: product_status.ACTIVE };

  return {
    ...whereWithoutAnd,
    is_deleted: false,
    ...statusFilter,
    ...(andConditions.length > 0 ? { AND: andConditions } : {}),
  };
}
