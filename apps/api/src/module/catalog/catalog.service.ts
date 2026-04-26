import { Injectable } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';

export type CatalogSearchItemType =
  | 'product'
  | 'category'
  | 'brand'
  | 'customer'
  | 'order'
  | 'coupon';

export interface CatalogSearchItem {
  id: string;
  type: CatalogSearchItemType;
  title: string;
  subtitle?: string | null;
  meta?: string | null;
  href: string;
}

export interface CatalogSearchSection {
  key: CatalogSearchItemType;
  label: string;
  items: CatalogSearchItem[];
}

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async search(
    q: string,
    limit = 5,
  ): Promise<{
    query: string;
    sections: CatalogSearchSection[];
    total: number;
  }> {
    const query = q.trim();
    const take = Math.min(Math.max(limit, 1), 10);

    if (!query) {
      return { query, sections: [], total: 0 };
    }

    const [products, categories, brands, customers, orders, coupons] =
      await Promise.all([
        this.prisma.product.findMany({
          where: {
            is_deleted: false,
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { sku: { contains: query, mode: 'insensitive' } },
              { slug: { contains: query, mode: 'insensitive' } },
            ],
          },
          take,
          orderBy: { updated_at: 'desc' },
          select: {
            id: true,
            name: true,
            slug: true,
            sku: true,
            category_name: true,
            status: true,
          },
        }),
        this.prisma.category.findMany({
          where: {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { slug: { contains: query, mode: 'insensitive' } },
              { description: { contains: query, mode: 'insensitive' } },
            ],
          },
          take,
          orderBy: { updated_at: 'desc' },
          select: {
            id: true,
            name: true,
            slug: true,
            // status: true,
          },
        }),
        this.prisma.brand.findMany({
          where: {
            OR: [{ name: { contains: query, mode: 'insensitive' } }],
          },
          take,
          orderBy: { updated_at: 'desc' },
          select: {
            id: true,
            name: true,
            status: true,
          },
        }),
        this.prisma.customer.findMany({
          where: {
            OR: [
              { email: { contains: query, mode: 'insensitive' } },
              { username: { contains: query, mode: 'insensitive' } },
              { phone: { contains: query, mode: 'insensitive' } },
              {
                user: {
                  full_name: {
                    contains: query,
                    mode: 'insensitive',
                  },
                },
              },
            ],
          },
          take,
          orderBy: { updated_at: 'desc' },
          select: {
            id: true,
            email: true,
            username: true,
            phone: true,
            user: {
              select: {
                full_name: true,
              },
            },
          },
        }),
        this.prisma.order.findMany({
          where: {
            OR: [
              { order_code: { contains: query, mode: 'insensitive' } },
              { receiver_name: { contains: query, mode: 'insensitive' } },
              { receiver_phone: { contains: query, mode: 'insensitive' } },
            ],
          },
          take,
          orderBy: { created_at: 'desc' },
          select: {
            id: true,
            order_code: true,
            receiver_name: true,
            receiver_phone: true,
            status: true,
          },
        }),
        this.prisma.coupon.findMany({
          where: {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { code: { contains: query, mode: 'insensitive' } },
            ],
          },
          take,
          orderBy: { updated_at: 'desc' },
          select: {
            id: true,
            name: true,
            code: true,
            is_active: true,
          },
        }),
      ]);

    const sections: CatalogSearchSection[] = [
      {
        key: 'product' as const,
        label: 'Products',
        items: products.map((item) => ({
          id: item.id,
          type: 'product' as const,
          title: item.name,
          subtitle: item.sku || item.category_name || null,
          meta: item.status,
          href: `/products/details/${item.slug}`,
        })),
      },
      {
        key: 'category' as const,
        label: 'Categories',
        items: categories.map((item) => ({
          id: item.id,
          type: 'category' as const,
          title: item.name,
          subtitle: item.slug,
          href: `/categories/${item.id}`,
        })),
      },
      {
        key: 'brand' as const,
        label: 'Brands',
        items: brands.map((item) => ({
          id: item.id,
          type: 'brand' as const,
          title: item.name,
          subtitle: item.status,
          href: `/brands/${item.id}`,
        })),
      },
      {
        key: 'customer' as const,
        label: 'Customers',
        items: customers.map((item) => ({
          id: item.id,
          type: 'customer' as const,
          title:
            item.user?.full_name || item.username || item.email || 'Customer',
          subtitle: item.email || item.phone || null,
          meta: item.username || null,
          href: `/customers/edit/${item.id}`,
        })),
      },
      {
        key: 'order' as const,
        label: 'Orders',
        items: orders.map((item) => ({
          id: item.id,
          type: 'order' as const,
          title: item.order_code,
          subtitle: item.receiver_name || item.receiver_phone || null,
          meta: item.status,
          href: `/orders/${item.order_code}`,
        })),
      },
      {
        key: 'coupon' as const,
        label: 'Coupons',
        items: coupons.map((item) => ({
          id: item.id,
          type: 'coupon' as const,
          title: item.name,
          subtitle: item.code,
          meta: item.is_active ? 'ACTIVE' : 'INACTIVE',
          href: `/coupons/${item.id}`,
        })),
      },
    ].filter((section) => section.items.length > 0);

    return {
      query,
      sections,
      total: sections.reduce((sum, section) => sum + section.items.length, 0),
    };
  }
}
