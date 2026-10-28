import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ConfigType } from '@nestjs/config';
import { stripeConfig } from 'app/config';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { RefundHelper } from 'app/module/order-refund/utils/refund-hellper';
import { OrderModule } from 'app/module/order/order.module';
import Stripe from 'stripe';
import { OrderRefundController } from './order-refund.controller';
import { OrderRefundService } from './order-refund.service';
import { OrderRefundRepository } from './repositories/order-refund.repository';
import { ConfirmManualRefundUseCase } from './use-cases/confirm-manual-refund.use-case';
import { GenerateOrderRefundUseCase } from './use-cases/generate-order-refund.usecase';
import { ListOrderRefundStatsUseCase } from './use-cases/list-order-refund-stats.use-case';
import { RefundOutOfStockUseCase } from './use-cases/refund-out-of-stock.use-case';
import { RetryRefundUseCase } from './use-cases/retry-refund.use-case';

@Module({
  imports: [PrismaModule, OrderModule, ConfigModule.forFeature(stripeConfig)],
  controllers: [OrderRefundController],
  providers: [
    OrderRefundService,
    OrderRefundRepository,
    RefundOutOfStockUseCase,
    ConfirmManualRefundUseCase,
    GenerateOrderRefundUseCase,
    ListOrderRefundStatsUseCase,
    RetryRefundUseCase,
    RefundHelper,
    {
      provide: Stripe,
      useFactory: (config: ConfigType<typeof stripeConfig>) => {
        return new Stripe(config.secretKey);
      },
      inject: [stripeConfig.KEY],
    },
  ],
  exports: [OrderRefundService, OrderRefundRepository],
})
export class OrderRefundModule {}
