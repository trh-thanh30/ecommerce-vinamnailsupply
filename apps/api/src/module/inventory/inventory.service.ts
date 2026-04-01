import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Inventory, inventory_action, Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { UpdateStockDto } from './dto/update-stock.dto';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * List all inventory records with product info and pagination
   */
  async findAll(query: {
    where: Prisma.InventoryWhereInput & { low_stock?: boolean };
    skip?: number;
    take?: number;
    orderBy?: Prisma.InventoryOrderByWithRelationInput;
  }) {
    const { where, skip, take, orderBy } = query;

    // Handle custom filters not in Prisma schema
    const { low_stock, ...prismaWhere } = where;

    let searchConditions: Prisma.InventoryWhereInput = prismaWhere;

    if (low_stock) {
      // Fetch IDs that meet the condition
      const allTracked = await this.prisma.inventory.findMany({
        where: {
          is_tracking: true,
          OR: [
            { product: { is_deleted: false } },
            { variant: { is_deleted: false } },
          ],
        },
        select: { id: true, quantity: true, min_quantity: true },
      });
      const lowStockIds = allTracked
        .filter((i) => i.quantity <= i.min_quantity)
        .map((i) => i.id);

      searchConditions = {
        ...searchConditions,
        id: { in: lowStockIds },
      };
    }

    const activeFilter: Prisma.InventoryWhereInput = {
      OR: [
        { product: { is_deleted: false } },
        { variant: { is_deleted: false } },
      ],
    };

    // Correctly combine existing filters (like search) with active status filter
    const finalWhere: Prisma.InventoryWhereInput = {
      AND: [searchConditions, activeFilter],
    };

    const [data, total] = await Promise.all([
      this.prisma.inventory.findMany({
        where: finalWhere,
        skip,
        take,
        orderBy,
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              status: true,
              base_price: true,
              category: { select: { name: true } },
              brand: { select: { name: true } },
            },
          },
          variant: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  sku: true,
                  status: true,
                  category: { select: { name: true } },
                  brand: { select: { name: true } },
                },
              },
            },
          },
        },
      }),
      this.prisma.inventory.count({ where: finalWhere }),
    ]);

    return { data, total };
  }

  /**
   * Create an inventory record. Accepts an optional transaction client.
   */
  async create(
    data: {
      product_id?: string;
      variant_id?: string;
      product_name: string;
      variant_name?: string;
      quantity?: number;
      min_quantity?: number;
      is_tracking?: boolean;
    },
    tx?: Prisma.TransactionClient,
  ): Promise<Inventory> {
    const client = tx || this.prisma;

    return client.inventory.create({
      data: {
        product_id: data.product_id,
        variant_id: data.variant_id,
        product_name: data.product_name,
        variant_name: data.variant_name,
        quantity: data.quantity ?? 0,
        min_quantity: data.min_quantity ?? 0,
        is_tracking: data.is_tracking ?? false,
        reserved: 0,
      },
    });
  }

  /**
   * Get inventory for a product
   */
  async getByProduct(productId: string): Promise<Inventory> {
    const inventory = await this.prisma.inventory.findUnique({
      where: { product_id: productId },
    });

    if (!inventory) {
      throw new NotFoundException(
        'Inventory record not found for this product',
      );
    }

    return inventory;
  }

  /**
   * Update inventory settings for a product. Accepts an optional transaction client.
   */
  async updateSettingsByProductId(
    productId: string,
    data: {
      quantity?: number;
      min_quantity?: number;
      is_tracking?: boolean;
    },
    tx?: Prisma.TransactionClient,
  ): Promise<Inventory> {
    const client = tx || this.prisma;

    // First check if inventory exists to avoid silent failures if it's somehow missing
    const inventory = await client.inventory.findUnique({
      where: { product_id: productId },
    });

    if (!inventory) {
      throw new NotFoundException(
        `Inventory record not found for product ID ${productId}`,
      );
    }

    const updated = await client.inventory.update({
      where: { product_id: productId },
      data: {
        quantity: data.quantity,
        min_quantity: data.min_quantity,
        is_tracking: data.is_tracking,
      },
    });

    if (data.quantity !== undefined) {
      await client.product.update({
        where: { id: productId },
        data: { quantity: data.quantity },
      });
    }

    return updated;
  }

  /**
   * Get inventory for a variant
   */
  async getByVariant(variantId: string): Promise<Inventory> {
    const inventory = await this.prisma.inventory.findUnique({
      where: { variant_id: variantId },
    });

    if (!inventory) {
      throw new NotFoundException(
        'Inventory record not found for this variant',
      );
    }

    return inventory;
  }

  /**
   * Update stock levels and log the change
   */
  async updateStock(
    inventoryId: string,
    dto: UpdateStockDto,
    userId?: string,
    tx?: Prisma.TransactionClient,
  ): Promise<Inventory> {
    const client = tx || this.prisma;
    const inventory = await client.inventory.findUnique({
      where: { id: inventoryId },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory record not found');
    }

    const { action, quantity, note, ref_id } = dto;
    let change = 0;

    switch (action) {
      case inventory_action.IMPORT:
      case inventory_action.RETURN:
        change = quantity;
        break;
      case inventory_action.EXPORT:
      case inventory_action.DAMAGE:
        change = -quantity;
        break;
      case inventory_action.ADJUST:
        change = quantity;
        break;
    }

    const afterQty = inventory.quantity + change;

    if (afterQty < 0) {
      throw new BadRequestException('Insufficient stock for this operation');
    }

    const execute = async (transaction: Prisma.TransactionClient) => {
      const updated = await transaction.inventory.update({
        where: { id: inventoryId },
        data: {
          quantity: { increment: change },
        },
      });

      if (updated.product_id) {
        await transaction.product.update({
          where: { id: updated.product_id },
          data: { quantity: { increment: change } },
        });
      } else if (updated.variant_id) {
        await transaction.productVariant.update({
          where: { id: updated.variant_id },
          data: { quantity: { increment: change } },
        });
      }

      await transaction.inventoryLog.create({
        data: {
          inventory_id: inventoryId,
          action,
          quantity: change,
          before_qty: inventory.quantity,
          after_qty: updated.quantity,
          note,
          ref_id,
          created_by: userId,
        },
      });

      return updated;
    };

    if (tx) {
      return execute(tx);
    } else {
      return this.prisma.$transaction(execute);
    }
  }

  /**
   * Reserve quantity for an order
   */
  async reserveStock(inventoryId: string, qty: number): Promise<void> {
    const inventory = await this.prisma.inventory.findUnique({
      where: { id: inventoryId },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory record not found');
    }

    if (inventory.quantity - inventory.reserved < qty) {
      throw new BadRequestException('Insufficient available stock to reserve');
    }

    await this.prisma.inventory.update({
      where: { id: inventoryId },
      data: {
        reserved: { increment: qty },
      },
    });
  }

  /**
   * Deduct from reserved when item ships
   */
  async fulfillOrder(inventoryId: string, qty: number): Promise<void> {
    const inventory = await this.prisma.inventory.findUnique({
      where: { id: inventoryId },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory record not found');
    }

    if (inventory.reserved < qty) {
      throw new BadRequestException(
        'Reserved quantity is less than fulfillment quantity',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.inventory.update({
        where: { id: inventoryId },
        data: {
          quantity: { decrement: qty },
          reserved: { decrement: qty },
        },
      });

      if (updated.product_id) {
        await tx.product.update({
          where: { id: updated.product_id },
          data: { quantity: { decrement: qty } },
        });
      } else if (updated.variant_id) {
        await tx.productVariant.update({
          where: { id: updated.variant_id },
          data: { quantity: { decrement: qty } },
        });
      }

      await tx.inventoryLog.create({
        data: {
          inventory_id: inventoryId,
          action: inventory_action.EXPORT,
          quantity: -qty,
          before_qty: inventory.quantity,
          after_qty: updated.quantity,
          note: 'Order fulfilled',
        },
      });
    });
  }

  /**
   * Cancel reservation
   */
  async cancelReservation(inventoryId: string, qty: number): Promise<void> {
    const inventory = await this.prisma.inventory.findUnique({
      where: { id: inventoryId },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory record not found');
    }

    const unreserve = Math.min(inventory.reserved, qty);

    await this.prisma.inventory.update({
      where: { id: inventoryId },
      data: {
        reserved: { decrement: unreserve },
      },
    });
  }

  /**
   * Get products/variants experiencing low stock.
   */
  async getLowStockAlerts(query?: { skip?: number; take?: number }) {
    const { skip = 0, take = 20 } = query || {};

    const allTracked = await this.prisma.inventory.findMany({
      where: {
        is_tracking: true,
        OR: [
          { product: { is_deleted: false } },
          { variant: { is_deleted: false } },
        ],
      },
      orderBy: { quantity: 'asc' },
    });

    const lowStockItems = allTracked.filter(
      (i) => i.quantity <= i.min_quantity,
    );

    return {
      data: lowStockItems.slice(skip, skip + take),
      total: lowStockItems.length,
    };
  }

  /**
   * Get inventory statistics for dashboard cards
   */
  async getStats() {
    const activeWhere = {
      OR: [
        { product: { is_deleted: false } },
        { variant: { is_deleted: false } },
      ],
    };

    const [total_items, tracked_items, total_quantity, allTracked] =
      await Promise.all([
        this.prisma.inventory.count({ where: activeWhere }),
        this.prisma.inventory.count({
          where: { ...activeWhere, is_tracking: true },
        }),
        this.prisma.inventory.aggregate({
          where: activeWhere,
          _sum: { quantity: true },
        }),
        this.prisma.inventory.findMany({
          where: { ...activeWhere, is_tracking: true },
          select: { quantity: true, min_quantity: true },
        }),
      ]);

    const low_stock_items = allTracked.filter(
      (i) => i.quantity <= i.min_quantity && i.quantity > 0,
    ).length;
    const out_of_stock_items = allTracked.filter((i) => i.quantity <= 0).length;

    return {
      success: true,
      data: {
        total_items,
        tracked_items,
        low_stock_items,
        out_of_stock_items,
        total_quantity: total_quantity._sum.quantity || 0,
      },
    };
  }

  /**
   * Get logs for an inventory record
   */
  async getLogs(inventoryId: string) {
    return this.prisma.inventoryLog.findMany({
      where: { inventory_id: inventoryId },
      orderBy: { created_at: 'desc' },
      include: {
        inventory: {
          select: {
            product_name: true,
            variant_name: true,
          },
        },
      },
      take: 100,
    });
  }
}
