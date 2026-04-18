import { Module } from '@nestjs/common';
import { ConfigModule, ConfigType } from '@nestjs/config';
import { stripeConfig } from 'app/config';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { InventoryModule } from 'app/module/inventory/inventory.module';
import { OrderModule } from 'app/module/order/order.module';
import Stripe from 'stripe';
import { WebhookController } from './webhook.controller';
import { WebhookService } from './webhook.service';

@Module({
  providers: [
    WebhookService,
    {
      provide: Stripe,
      useFactory: (config: ConfigType<typeof stripeConfig>) => {
        return new Stripe(config.secretKey);
      },
      inject: [stripeConfig.KEY],
    },
    PrismaService,
  ],
  controllers: [WebhookController],
  imports: [
    ConfigModule.forFeature(stripeConfig),
    InventoryModule,
    OrderModule,
  ],
})
export class WebhookModule {}
