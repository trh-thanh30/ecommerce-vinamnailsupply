import { Module } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { stripeConfig } from 'app/config';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { OrderModule } from 'app/module/order/order.module';
import Stripe from 'stripe';
import { OrderRefundController } from './order-refund.controller';
import { OrderRefundService } from './order-refund.service';
import { OrderRefundRepository } from './repository/order-refund.repository';
import { ConfirmManualRefundUseCase } from './use-cases/confirm-manual-refund.use-case';
import { GenerateOrderRefundUseCase } from './use-cases/generate-order-refund.usecase';
import { RefundOutOfStockUseCase } from './use-cases/refund-out-of-stock.use-case';

@Module({
  imports: [PrismaModule, OrderModule],
  controllers: [OrderRefundController],
  providers: [
    OrderRefundService,
    OrderRefundRepository,
    RefundOutOfStockUseCase,
    ConfirmManualRefundUseCase,
    GenerateOrderRefundUseCase,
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
