import { Module } from '@nestjs/common';
import { ConfigModule, ConfigType } from '@nestjs/config';
import { stripeConfig } from 'app/config';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { EmailModule } from 'app/module/email/email.module';
import { NotificationModule } from 'app/module/notification/notification.module';
import { SettingsModule } from 'app/module/settings/settings.module';
import { ShippingModule } from 'app/module/shipping-fee/shipping-fee.module';
import { InvoiceModule } from './invoice/invoice.module';
import { InvoiceNumberAllocatorService } from './invoice-number-allocator.service';
import { OrderAdminController } from './order-admin.controller';
import { OrderAdminService } from './order-admin.service';
import { OrderInvoiceService } from './order-invoice.service';
import { OrderNotificationService } from './order-notification.service';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';
import { OrderRepository } from './repository/order.repository';
import { CalculateAdminOrderShippingUseCase } from './use-cases/calculate-admin-order-shipping.use-case';
import { ConfirmAdminOrderUseCase } from './use-cases/confirm-admin-order.use-case';
import { CreateAdminOrderUseCase } from './use-cases/create-admin-order.use-case';
import { CreateAdminOrderPaymentLinkUseCase } from './use-cases/create-admin-order-payment-link.use-case';
import { CreateOrderUseCase } from './use-cases/create-order.use-case';
import { GenerateOrderCodeUseCase } from './use-cases/gen-code.usecase';
import { GetAdminOrderUseCase } from './use-cases/get-admin-order.use-case';
import { GetCustomerOrderUseCase } from './use-cases/get-customer-order.use-case';
import { GetOrderStatsUseCase } from './use-cases/get-order-stats.use-case';
import { IncrementSoldCountForCompletedOrderUseCase } from './use-cases/increment-sold-count-for-completed-order.use-case';
import { ListAdminOrdersUseCase } from './use-cases/list-admin-orders.use-case';
import { ListCustomerOrdersUseCase } from './use-cases/list-customer-orders.use-case';
import { SearchAdminOrderCustomersUseCase } from './use-cases/search-admin-order-customers.use-case';
import { SearchAdminOrderProductsUseCase } from './use-cases/search-admin-order-products.use-case';
import { UpdateOrderStatusUseCase } from './use-cases/update-order-status.use-case';
import { UpdateOrderPaymentUseCase } from './use-cases/update-order-payment.use-case';
import { UpdateOrderCustomerInfoUseCase } from './use-cases/update-order-customer-info.use-case';
import { ProcessAdminOrderStockUseCase } from './use-cases/process-admin-order-stock.use-case';
import { UpdateInvoiceNumberUseCase } from './use-cases/update-invoice-number.use-case';
import Stripe from 'stripe';

@Module({
  imports: [
    PrismaModule,
    EmailModule,
    NotificationModule,
    SettingsModule,
    ShippingModule,
    InvoiceModule,
    ConfigModule.forFeature(stripeConfig),
  ],
  controllers: [OrderAdminController, OrderController],
  providers: [
    OrderService,
    OrderAdminService,
    OrderInvoiceService,
    OrderNotificationService,
    InvoiceNumberAllocatorService,
    OrderRepository,
    GenerateOrderCodeUseCase,
    CalculateAdminOrderShippingUseCase,
    CreateAdminOrderUseCase,
    CreateAdminOrderPaymentLinkUseCase,
    ConfirmAdminOrderUseCase,
    CreateOrderUseCase,
    SearchAdminOrderCustomersUseCase,
    SearchAdminOrderProductsUseCase,
    ListCustomerOrdersUseCase,
    GetCustomerOrderUseCase,
    ListAdminOrdersUseCase,
    GetAdminOrderUseCase,
    UpdateOrderStatusUseCase,
    UpdateOrderPaymentUseCase,
    UpdateOrderCustomerInfoUseCase,
    ProcessAdminOrderStockUseCase,
    GetOrderStatsUseCase,
    IncrementSoldCountForCompletedOrderUseCase,
    UpdateInvoiceNumberUseCase,
    {
      provide: Stripe,
      useFactory: (config: ConfigType<typeof stripeConfig>) => {
        return new Stripe(config.secretKey);
      },
      inject: [stripeConfig.KEY],
    },
  ],
  exports: [
    OrderService,
    OrderAdminService,
    OrderInvoiceService,
    OrderNotificationService,
    InvoiceNumberAllocatorService,
    OrderRepository,
    IncrementSoldCountForCompletedOrderUseCase,
  ],
})
export class OrderModule {}
