import { Injectable } from '@nestjs/common';
import { Inventory, Prisma } from '@prisma/client';
import { UpdateStockDto } from './dto/update-stock.dto';
import {
  CreateInventoryInput,
  CreateInventoryUseCase,
} from './use-cases/create-inventory.use-case';
import { CancelReservationUseCase } from './use-cases/cancel-reservation.use-case';
import { FulfillOrderUseCase } from './use-cases/fulfill-order.use-case';
import {
  GetInventoryLogsUseCase,
  ListInventoryLogsQuery,
} from './use-cases/get-inventory-logs.use-case';
import { GetInventoryStatsUseCase } from './use-cases/get-inventory-stats.use-case';
import { GetInventoryUseCase } from './use-cases/get-inventory.use-case';
import { GetLowStockAlertsUseCase } from './use-cases/get-low-stock-alerts.use-case';
import { ListInventoryUseCase } from './use-cases/list-inventory.use-case';
import { ReserveStockUseCase } from './use-cases/reserve-stock.use-case';
import { UpdateInventorySettingsUseCase } from './use-cases/update-inventory-settings.use-case';
import { UpdateStockUseCase } from './use-cases/update-stock.use-case';

@Injectable()
export class InventoryService {
  constructor(
    private readonly listInventoryUseCase: ListInventoryUseCase,
    private readonly createInventoryUseCase: CreateInventoryUseCase,
    private readonly getInventoryUseCase: GetInventoryUseCase,
    private readonly updateInventorySettingsUseCase: UpdateInventorySettingsUseCase,
    private readonly updateStockUseCase: UpdateStockUseCase,
    private readonly reserveStockUseCase: ReserveStockUseCase,
    private readonly fulfillOrderUseCase: FulfillOrderUseCase,
    private readonly cancelReservationUseCase: CancelReservationUseCase,
    private readonly getLowStockAlertsUseCase: GetLowStockAlertsUseCase,
    private readonly getInventoryStatsUseCase: GetInventoryStatsUseCase,
    private readonly getInventoryLogsUseCase: GetInventoryLogsUseCase,
  ) {}

  findAll(query: {
    where: Prisma.InventoryWhereInput & { low_stock?: boolean };
    skip?: number;
    take?: number;
    orderBy?:
      | Prisma.InventoryOrderByWithRelationInput
      | Prisma.InventoryOrderByWithRelationInput[];
    search?: string;
  }) {
    return this.listInventoryUseCase.execute(query);
  }

  create(
    data: CreateInventoryInput,
    tx?: Prisma.TransactionClient,
  ): Promise<Inventory> {
    return this.createInventoryUseCase.execute(data, tx);
  }

  getByProduct(productId: string): Promise<Inventory> {
    return this.getInventoryUseCase.byProduct(productId);
  }

  updateSettingsByProductId(
    productId: string,
    data: {
      quantity?: number;
      min_quantity?: number;
      is_tracking?: boolean;
    },
    tx?: Prisma.TransactionClient,
  ): Promise<Inventory> {
    return this.updateInventorySettingsUseCase.byProductId(productId, data, tx);
  }

  getByVariant(variantId: string): Promise<Inventory> {
    return this.getInventoryUseCase.byVariant(variantId);
  }

  findById(id: string): Promise<Inventory> {
    return this.getInventoryUseCase.byId(id);
  }

  updateStock(
    inventoryId: string,
    dto: UpdateStockDto,
    userId?: string,
    tx?: Prisma.TransactionClient,
  ): Promise<Inventory> {
    return this.updateStockUseCase.execute(inventoryId, dto, userId, tx);
  }

  reserveStock(inventoryId: string, qty: number): Promise<void> {
    return this.reserveStockUseCase.execute(inventoryId, qty);
  }

  fulfillOrder(inventoryId: string, qty: number): Promise<void> {
    return this.fulfillOrderUseCase.execute(inventoryId, qty);
  }

  cancelReservation(inventoryId: string, qty: number): Promise<void> {
    return this.cancelReservationUseCase.execute(inventoryId, qty);
  }

  getLowStockAlerts(query?: { skip?: number; take?: number }) {
    return this.getLowStockAlertsUseCase.execute(query);
  }

  getStats() {
    return this.getInventoryStatsUseCase.execute();
  }

  getLogs(inventoryId: string) {
    return this.getInventoryLogsUseCase.execute(inventoryId);
  }

  getAllLogs(query: ListInventoryLogsQuery) {
    return this.getInventoryLogsUseCase.listAll(query);
  }
}
