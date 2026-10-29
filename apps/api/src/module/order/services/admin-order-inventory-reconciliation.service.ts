import { Injectable } from '@nestjs/common';
import { inventory_action, Prisma, type User } from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import { OrderAdminRepository } from '../repositories/order-admin.repository';
import type { CalculatedAdminOrderItem } from './admin-order-calculation.service';

type ExistingStockLine = {
  product_id: string | null;
  variant_id: string | null;
  combo_id: string | null;
  name: string;
  quantity: number;
};

type OrderForInventoryEdit = {
  id: string;
  order_code: string;
  items: ExistingStockLine[];
};

type StockGroup = {
  productId: string | null;
  variantId: string | null;
  name: string;
  quantity: number;
};

@Injectable()
export class AdminOrderInventoryReconciliationService {
  constructor(private readonly orderAdminRepository: OrderAdminRepository) {}

  async reconcile(
    order: OrderForInventoryEdit,
    nextItems: CalculatedAdminOrderItem[],
    actor: Pick<User, 'id'>,
    tx: Prisma.TransactionClient,
  ) {
    const previousGroups = this.groupStockLines(order.items);
    const nextGroups = this.groupStockLines(
      nextItems.map((item) => ({
        product_id: item.productId,
        variant_id: item.variantId,
        combo_id: null,
        name: item.name,
        quantity: item.quantity,
      })),
    );
    const keys = new Set([...previousGroups.keys(), ...nextGroups.keys()]);
    let adjustedLineCount = 0;
    let inventoryDeltaUnits = 0;

    for (const key of keys) {
      const previous = previousGroups.get(key);
      const next = nextGroups.get(key);
      const requestedDelta = (next?.quantity ?? 0) - (previous?.quantity ?? 0);
      if (requestedDelta === 0) continue;

      const adjustment = await this.reconcileTrackedInventory(
        order,
        next ?? previous!,
        next?.quantity ?? 0,
        actor,
        tx,
      );
      if (adjustment !== 0) {
        adjustedLineCount += 1;
        inventoryDeltaUnits += adjustment;
      }
    }

    await this.reconcileProductSoldCounts(order.items, nextItems, tx);
    await this.reconcileRemovedComboSoldCounts(order.items, tx);

    return { adjustedLineCount, inventoryDeltaUnits };
  }

  private async reconcileTrackedInventory(
    order: OrderForInventoryEdit,
    item: StockGroup,
    desiredQuantity: number,
    actor: Pick<User, 'id'>,
    tx: Prisma.TransactionClient,
  ) {
    if (!item.productId) return 0;

    const inventory = await this.orderAdminRepository.findInventoryForOrderItem(
      { product_id: item.productId, variant_id: item.variantId },
      tx,
    );
    if (!inventory?.is_tracking) return 0;

    const processedQuantity =
      await this.orderAdminRepository.findProcessedInventoryQuantityForOrder(
        inventory.id,
        order.id,
        tx,
      );
    const delta = desiredQuantity - processedQuantity;
    if (delta === 0) return 0;

    if (delta > 0) {
      const updated =
        await this.orderAdminRepository.decrementInventoryQuantityIfAvailable(
          inventory.id,
          delta,
          tx,
        );
      if (!updated) {
        const current = await this.orderAdminRepository.findInventoryById(
          inventory.id,
          tx,
        );
        throw new BadRequestError(
          `${item.name} has insufficient stock. Available ${current?.quantity ?? 0}, requested ${delta}`,
          'ORDER_EDIT_INSUFFICIENT_STOCK',
        );
      }

      await this.adjustStockSnapshot(updated, -delta, tx);
      await this.orderAdminRepository.createInventoryLog(
        {
          inventory_id: inventory.id,
          action: inventory_action.EXPORT,
          quantity: -delta,
          before_qty: updated.quantity + delta,
          after_qty: updated.quantity,
          note: `Adjusted by admin order edit for #${order.order_code}`,
          ref_id: order.id,
          created_by: actor.id,
        },
        tx,
      );
      return delta;
    }

    const returnedQuantity = Math.abs(delta);
    const updated = await this.orderAdminRepository.incrementInventoryQuantity(
      inventory.id,
      returnedQuantity,
      tx,
    );
    await this.adjustStockSnapshot(updated, returnedQuantity, tx);
    await this.orderAdminRepository.createInventoryLog(
      {
        inventory_id: inventory.id,
        action: inventory_action.RETURN,
        quantity: returnedQuantity,
        before_qty: updated.quantity - returnedQuantity,
        after_qty: updated.quantity,
        note: `Returned by admin order edit for #${order.order_code}`,
        ref_id: order.id,
        created_by: actor.id,
      },
      tx,
    );
    return delta;
  }

  private adjustStockSnapshot(
    inventory: { product_id: string | null; variant_id: string | null },
    delta: number,
    tx: Prisma.TransactionClient,
  ) {
    if (inventory.product_id) {
      return this.orderAdminRepository.adjustProductQuantity(
        inventory.product_id,
        delta,
        tx,
      );
    }
    if (inventory.variant_id) {
      return this.orderAdminRepository.adjustVariantQuantity(
        inventory.variant_id,
        delta,
        tx,
      );
    }
  }

  private async reconcileProductSoldCounts(
    previousItems: ExistingStockLine[],
    nextItems: CalculatedAdminOrderItem[],
    tx: Prisma.TransactionClient,
  ) {
    const previous = this.groupProductQuantities(previousItems);
    const next = this.groupProductQuantities(
      nextItems.map((item) => ({
        product_id: item.productId,
        variant_id: item.variantId,
        combo_id: null,
        name: item.name,
        quantity: item.quantity,
      })),
    );

    for (const productId of new Set([...previous.keys(), ...next.keys()])) {
      const delta = (next.get(productId) ?? 0) - (previous.get(productId) ?? 0);
      if (delta !== 0) {
        await this.orderAdminRepository.adjustProductSoldCount(
          productId,
          delta,
          tx,
        );
      }
    }
  }

  private async reconcileRemovedComboSoldCounts(
    previousItems: ExistingStockLine[],
    tx: Prisma.TransactionClient,
  ) {
    const combos = new Map<string, number>();
    previousItems.forEach((item) => {
      if (item.combo_id) {
        combos.set(
          item.combo_id,
          (combos.get(item.combo_id) ?? 0) + item.quantity,
        );
      }
    });

    for (const [comboId, quantity] of combos) {
      await this.orderAdminRepository.adjustComboSoldCount(
        comboId,
        -quantity,
        tx,
      );
    }
  }

  private groupStockLines(items: ExistingStockLine[]) {
    const groups = new Map<string, StockGroup>();
    items.forEach((item) => {
      const key = item.variant_id
        ? `variant:${item.variant_id}`
        : item.product_id
          ? `product:${item.product_id}`
          : `combo:${item.combo_id}`;
      const current = groups.get(key);
      if (current) {
        current.quantity += item.quantity;
      } else {
        groups.set(key, {
          productId: item.product_id,
          variantId: item.variant_id,
          name: item.name,
          quantity: item.quantity,
        });
      }
    });
    return groups;
  }

  private groupProductQuantities(items: ExistingStockLine[]) {
    const quantities = new Map<string, number>();
    items.forEach((item) => {
      if (item.product_id) {
        quantities.set(
          item.product_id,
          (quantities.get(item.product_id) ?? 0) + item.quantity,
        );
      }
    });
    return quantities;
  }
}
