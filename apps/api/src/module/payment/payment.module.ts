import { Logger, Module } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { PaymentController } from './payment.controller';
import { CartModule } from 'app/module/cart/cart.module';
import { CouponModule } from 'app/module/coupon/coupon.module';
import { ShippingModule } from 'app/module/shipping-fee/shipping-fee.module';
import { AddressModule } from 'app/module/address/address.module';
import { stripeConfig } from 'app/config';
import { ConfigType } from '@nestjs/config';
import Stripe from 'stripe';
import { OrderModule } from 'app/module/order/order.module';
import { InventoryModule } from 'app/module/inventory/inventory.module';
import { LoyaltyModule } from 'app/module/loyalty/loyalty.module';
import { VatSettingModule } from 'app/module/vat-setting/vat-setting.module';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { PaymentRepository } from './repository/payment.repository';
import { CheckoutStateUseCase } from './use-cases/checkout-state.use-case';
import { CreatePaymentIntentUseCase } from './use-cases/create-payment-intent.use-case';
import { FulfillPaidOrderUseCase } from './use-cases/fulfill-paid-order.use-case';
import { PreviewCheckoutUseCase } from './use-cases/preview-checkout.use-case';
import { RefundPaymentUseCase } from './use-cases/refund-payment.use-case';

@Module({
  imports: [
    CartModule,
    CouponModule,
    ShippingModule,
    AddressModule,
    OrderModule,
    InventoryModule,
    LoyaltyModule,
    VatSettingModule,
    PrismaModule,
  ],
  controllers: [PaymentController],
  providers: [
    PaymentService,
    PaymentRepository,
    CheckoutStateUseCase,
    CreatePaymentIntentUseCase,
    FulfillPaidOrderUseCase,
    PreviewCheckoutUseCase,
    RefundPaymentUseCase,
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
