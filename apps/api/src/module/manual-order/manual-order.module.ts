import { Module } from '@nestjs/common';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { InvoiceModule } from 'app/module/order/invoice/invoice.module';
import { SettingsModule } from 'app/module/settings/settings.module';
import { ManualOrderController } from './manual-order.controller';
import { ManualOrderService } from './manual-order.service';
import { ManualOrderRepository } from './repository/manual-order.repository';
import { AssertUniqueManualInvoiceNumberUseCase } from './use-cases/assert-unique-manual-invoice-number.use-case';
import { CreateManualOrderUseCase } from './use-cases/create-manual-order.use-case';
import { GenerateManualOrderCodeUseCase } from './use-cases/generate-manual-order-code.use-case';
import { GenerateManualOrderInvoiceUseCase } from './use-cases/generate-manual-order-invoice.use-case';
import { GetManualOrderStatsUseCase } from './use-cases/get-manual-order-stats.use-case';
import { GetManualOrderUseCase } from './use-cases/get-manual-order.use-case';
import { ListManualOrdersUseCase } from './use-cases/list-manual-orders.use-case';
import { SearchManualOrderCustomersUseCase } from './use-cases/search-manual-order-customers.use-case';
import { SearchManualOrderProductsUseCase } from './use-cases/search-manual-order-products.use-case';
import { SubmitManualOrderUseCase } from './use-cases/submit-manual-order.use-case';
import { UpdateManualOrderUseCase } from './use-cases/update-manual-order.use-case';
import { VoidManualOrderUseCase } from './use-cases/void-manual-order.use-case';

@Module({
  imports: [PrismaModule, InvoiceModule, SettingsModule],
  controllers: [ManualOrderController],
  providers: [
    ManualOrderService,
    ManualOrderRepository,
    GenerateManualOrderCodeUseCase,
    AssertUniqueManualInvoiceNumberUseCase,
    ListManualOrdersUseCase,
    GetManualOrderUseCase,
    CreateManualOrderUseCase,
    UpdateManualOrderUseCase,
    SubmitManualOrderUseCase,
    VoidManualOrderUseCase,
    SearchManualOrderCustomersUseCase,
    SearchManualOrderProductsUseCase,
    GenerateManualOrderInvoiceUseCase,
    GetManualOrderStatsUseCase,
  ],
  exports: [ManualOrderService],
})
export class ManualOrderModule {}
