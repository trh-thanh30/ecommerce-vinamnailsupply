import { Module } from '@nestjs/common';
import { WebhookService } from './webhook.service';
import { WebhookController } from './webhook.controller';
import { ConfigModule, ConfigType } from '@nestjs/config';
import { stripeConfig } from 'app/config';
import Stripe from 'stripe';
import { PrismaService } from 'app/database/prisma/prisma.service';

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
  imports: [ConfigModule.forFeature(stripeConfig)],
})
export class WebhookModule {}
