import { Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { InventoryRepository } from './repositories/inventory.repository';
import { CancelReservationUseCase } from './use-cases/cancel-reservation.use-case';
import { CreateInventoryUseCase } from './use-cases/create-inventory.use-case';
import { FulfillOrderUseCase } from './use-cases/fulfill-order.use-case';
import { GetInventoryLogsUseCase } from './use-cases/get-inventory-logs.use-case';
import { GetInventoryStatsUseCase } from './use-cases/get-inventory-stats.use-case';
import { GetInventoryUseCase } from './use-cases/get-inventory.use-case';
import { GetLowStockAlertsUseCase } from './use-cases/get-low-stock-alerts.use-case';
import { ListInventoryUseCase } from './use-cases/list-inventory.use-case';
import { ReserveStockUseCase } from './use-cases/reserve-stock.use-case';
import { UpdateInventorySettingsUseCase } from './use-cases/update-inventory-settings.use-case';
import { UpdateStockUseCase } from './use-cases/update-stock.use-case';

@Module({
  controllers: [InventoryController],
  providers: [
    InventoryService,
    InventoryRepository,
    PrismaService,
    CancelReservationUseCase,
    CreateInventoryUseCase,
    FulfillOrderUseCase,
    GetInventoryLogsUseCase,
    GetInventoryStatsUseCase,
    GetInventoryUseCase,
    GetLowStockAlertsUseCase,
    ListInventoryUseCase,
    ReserveStockUseCase,
    UpdateInventorySettingsUseCase,
    UpdateStockUseCase,
  ],
  exports: [InventoryService],
})
export class InventoryModule {}
