import { Logger, Module } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { PaymentController } from './payment.controller';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CartModule } from 'app/module/cart/cart.module';
import { CouponModule } from 'app/module/coupon/coupon.module';
import { ShippingFeeModule } from 'app/module/shipping-fee/shipping-fee.module';
import { AddressModule } from 'app/module/address/address.module';
import { GenerateOrderCodeUseCase } from 'app/module/order/use-case/gen-code.usercase';
import { stripeConfig } from 'app/config';
import { ConfigType } from '@nestjs/config';
import Stripe from 'stripe';

@Module({
  imports: [CartModule, CouponModule, ShippingFeeModule, AddressModule],
  controllers: [PaymentController],
  providers: [
    PaymentService,
    PrismaService,
    GenerateOrderCodeUseCase,
    Logger,
    {
      provide: Stripe,
      useFactory: (config: ConfigType<typeof stripeConfig>) => {
        return new Stripe(config.secretKey);
      },
      inject: [stripeConfig.KEY],
    },
  ],
})
export class PaymentModule {}
