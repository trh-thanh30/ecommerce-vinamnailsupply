import { Module } from '@nestjs/common';
import { ConfigModule, ConfigType } from '@nestjs/config';
import { stripeConfig } from 'app/config';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { EmailModule } from 'app/module/email/email.module';
import { NotificationModule } from 'app/module/notification/notification.module';
import { SettingsModule } from 'app/module/settings/settings.module';
import { ShippingModule } from 'app/module/shipping-fee/shipping-fee.module';
import { InvoiceModule } from './invoice/invoice.module';
import { OrderAdminController } from './controllers/order-admin.controller';
import { OrderController } from './controllers/order.controller';
import { AdminOrderCalculationService } from './services/admin-order-calculation.service';
import { InvoiceNumberAllocatorService } from './services/invoice-number-allocator.service';
import { OrderAdminService } from './services/order-admin.service';
import { OrderInvoiceService } from './services/order-invoice.service';
import { OrderNotificationService } from './services/order-notification.service';
import { OrderService } from './services/order.service';
import { ProFormaInvoiceService } from './services/pro-forma-invoice.service';
import { OrderRepository } from './repositories/order.repository';
import { OrderAdminRepository } from './repositories/order-admin.repository';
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
import { SendOrderInvoiceEmailUseCase } from './use-cases/send-order-invoice-email.use-case';
import { HardDeleteAdminOrderUseCase } from './use-cases/hard-delete-admin-order.use-case';
import { GetAdminOrderEditUseCase } from './use-cases/get-admin-order-edit.use-case';
import { PreviewAdminOrderEditUseCase } from './use-cases/preview-admin-order-edit.use-case';
import { UpdateAdminOrderUseCase } from './use-cases/update-admin-order.use-case';
import { AdminOrderInventoryReconciliationService } from './services/admin-order-inventory-reconciliation.service';
import { AdminOrderPaymentReconciliationService } from './services/admin-order-payment-reconciliation.service';
import { AdminOrderCheckoutSessionService } from './services/admin-order-checkout-session.service';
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
    ProFormaInvoiceService,
    AdminOrderCalculationService,
    InvoiceNumberAllocatorService,
    OrderRepository,
    OrderAdminRepository,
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
    SendOrderInvoiceEmailUseCase,
    HardDeleteAdminOrderUseCase,
    GetAdminOrderEditUseCase,
    PreviewAdminOrderEditUseCase,
    UpdateAdminOrderUseCase,
    AdminOrderInventoryReconciliationService,
    AdminOrderPaymentReconciliationService,
    AdminOrderCheckoutSessionService,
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
