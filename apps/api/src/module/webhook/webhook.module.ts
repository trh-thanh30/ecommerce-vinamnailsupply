import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigType } from '@nestjs/config';
import { stripeConfig } from 'app/config';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { InventoryModule } from 'app/module/inventory/inventory.module';
import { LoyaltyModule } from 'app/module/loyalty/loyalty.module';
import { OrderModule } from 'app/module/order/order.module';
import { OrderRefundModule } from 'app/module/order-refund/order-refund.module';
import Stripe from 'stripe';
import { WebhookRepository } from './repositories/webhook.repository';
import { FulfillWebhookPaidOrderUseCase } from './use-cases/fulfill-webhook-paid-order.use-case';
import { HandleCheckoutSessionCompletedUseCase } from './use-cases/handle-checkout-session-completed.use-case';
import { HandlePaymentFailedUseCase } from './use-cases/handle-payment-failed.use-case';
import { HandlePaymentSucceededUseCase } from './use-cases/handle-payment-succeeded.use-case';
import { HandleRefundSucceededUseCase } from './use-cases/handle-refund-succeeded.use-case';
import { WebhookController } from './webhook.controller';
import { WebhookService } from './webhook.service';

@Module({
  providers: [
    WebhookService,
    WebhookRepository,
    FulfillWebhookPaidOrderUseCase,
    HandleCheckoutSessionCompletedUseCase,
    HandlePaymentSucceededUseCase,
    HandlePaymentFailedUseCase,
    HandleRefundSucceededUseCase,
    Logger,
    {
      provide: Stripe,
      useFactory: (config: ConfigType<typeof stripeConfig>) => {
        return new Stripe(config.secretKey);
      },
      inject: [stripeConfig.KEY],
    },
  ],
  controllers: [WebhookController],
  imports: [
    PrismaModule,
    ConfigModule.forFeature(stripeConfig),
    InventoryModule,
    LoyaltyModule,
    OrderModule,
    OrderRefundModule,
  ],
})
export class WebhookModule {}
