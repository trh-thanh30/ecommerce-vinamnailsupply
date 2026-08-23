import { Injectable } from '@nestjs/common';
import { order_status, type User } from '@prisma/client';
import { NotFoundError } from 'app/common/response';
import { CalculateAdminOrderShippingDto } from '../dto/calculate-admin-order-shipping.dto';
import { ConfirmAdminOrderDto } from '../dto/confirm-admin-order.dto';
import { CreateAdminOrderDto } from '../dto/create-admin-order.dto';
import { UpdateOrderPaymentDto } from '../dto/update-order-payment.dto';
import { UpdateOrderCustomerInfoDto } from '../dto/update-order-customer-info.dto';
import { OrderNotificationService } from './order-notification.service';
import { CalculateAdminOrderShippingUseCase } from '../use-cases/calculate-admin-order-shipping.use-case';
import { ConfirmAdminOrderUseCase } from '../use-cases/confirm-admin-order.use-case';
import { CreateAdminOrderUseCase } from '../use-cases/create-admin-order.use-case';
import { CreateAdminOrderPaymentLinkUseCase } from '../use-cases/create-admin-order-payment-link.use-case';
import { GetAdminOrderUseCase } from '../use-cases/get-admin-order.use-case';
import { GetOrderStatsUseCase } from '../use-cases/get-order-stats.use-case';
import { ListAdminOrdersUseCase } from '../use-cases/list-admin-orders.use-case';
import { SearchAdminOrderCustomersUseCase } from '../use-cases/search-admin-order-customers.use-case';
import { SearchAdminOrderProductsUseCase } from '../use-cases/search-admin-order-products.use-case';
import { UpdateOrderPaymentUseCase } from '../use-cases/update-order-payment.use-case';
import { UpdateOrderCustomerInfoUseCase } from '../use-cases/update-order-customer-info.use-case';
import { UpdateInvoiceNumberDto } from '../dto/update-invoice-number.dto';
import { UpdateInvoiceNumberUseCase } from '../use-cases/update-invoice-number.use-case';
import { UpdateOrderStatusUseCase } from '../use-cases/update-order-status.use-case';
import { SendOrderInvoiceEmailUseCase } from '../use-cases/send-order-invoice-email.use-case';
import { HardDeleteAdminOrderUseCase } from '../use-cases/hard-delete-admin-order.use-case';
import { GetAdminOrderEditUseCase } from '../use-cases/get-admin-order-edit.use-case';
import { PreviewAdminOrderEditUseCase } from '../use-cases/preview-admin-order-edit.use-case';
import { UpdateAdminOrderDto } from '../dto/update-admin-order.dto';
import { UpdateAdminOrderUseCase } from '../use-cases/update-admin-order.use-case';

@Injectable()
export class OrderAdminService {
  constructor(
    private readonly listAdminOrdersUseCase: ListAdminOrdersUseCase,
    private readonly getAdminOrderUseCase: GetAdminOrderUseCase,
    private readonly updateOrderStatusUseCase: UpdateOrderStatusUseCase,
    private readonly getOrderStatsUseCase: GetOrderStatsUseCase,
    private readonly orderNotificationService: OrderNotificationService,
    private readonly createAdminOrderUseCase: CreateAdminOrderUseCase,
    private readonly createAdminOrderPaymentLinkUseCase: CreateAdminOrderPaymentLinkUseCase,
    private readonly confirmAdminOrderUseCase: ConfirmAdminOrderUseCase,
    private readonly updateOrderPaymentUseCase: UpdateOrderPaymentUseCase,
    private readonly updateOrderCustomerInfoUseCase: UpdateOrderCustomerInfoUseCase,
    private readonly calculateAdminOrderShippingUseCase: CalculateAdminOrderShippingUseCase,
    private readonly searchAdminOrderCustomersUseCase: SearchAdminOrderCustomersUseCase,
    private readonly searchAdminOrderProductsUseCase: SearchAdminOrderProductsUseCase,
    private readonly updateInvoiceNumberUseCase: UpdateInvoiceNumberUseCase,
    private readonly sendOrderInvoiceEmailUseCase: SendOrderInvoiceEmailUseCase,
    private readonly hardDeleteAdminOrderUseCase: HardDeleteAdminOrderUseCase,
    private readonly getAdminOrderEditUseCase: GetAdminOrderEditUseCase,
    private readonly previewAdminOrderEditUseCase: PreviewAdminOrderEditUseCase,
    private readonly updateAdminOrderUseCase: UpdateAdminOrderUseCase,
  ) {}

  findAll(query: {
    where: Record<string, any>;
    skip: number;
    take: number;
    orderBy: Record<string, 'asc' | 'desc'>[];
  }) {
    return this.listAdminOrdersUseCase.execute(query);
  }

  create(dto: CreateAdminOrderDto, actor: User) {
    return this.createAdminOrderUseCase.execute(dto, actor);
  }

  async createPaymentLink(orderCode: string) {
    const paymentLink =
      await this.createAdminOrderPaymentLinkUseCase.execute(orderCode);

    if (paymentLink.generated_new_link && paymentLink.payment_link_url) {
      const order = await this.getAdminOrderUseCase.byCode(orderCode);

      if (order) {
        await this.orderNotificationService.sendOrderPaymentLink(
          order.id,
          paymentLink.payment_link_url,
          paymentLink.checkout_session_id,
        );
      }
    }

    return paymentLink;
  }

  confirm(orderCode: string, dto: ConfirmAdminOrderDto) {
    return this.confirmAdminOrderUseCase.execute(orderCode, dto);
  }

  calculateShipping(dto: CalculateAdminOrderShippingDto) {
    return this.calculateAdminOrderShippingUseCase.execute(dto);
  }

  searchCustomers(q: string, limit = 8) {
    return this.searchAdminOrderCustomersUseCase.execute(q, limit);
  }

  searchProducts(q: string, customerId?: string, limit = 8) {
    return this.searchAdminOrderProductsUseCase.execute(q, customerId, limit);
  }

  findOne(id: string) {
    return this.getAdminOrderUseCase.byId(id);
  }

  findOneByCode(orderCode: string) {
    return this.getAdminOrderUseCase.byCode(orderCode);
  }

  getEditDetail(orderCode: string) {
    return this.getAdminOrderEditUseCase.execute(orderCode);
  }

  previewEdit(orderCode: string, dto: UpdateAdminOrderDto) {
    return this.previewAdminOrderEditUseCase.execute(orderCode, dto);
  }

  update(orderCode: string, dto: UpdateAdminOrderDto, actor: User) {
    return this.updateAdminOrderUseCase.execute(orderCode, dto, actor);
  }

  updateStatus(id: string, status: order_status) {
    return this.updateOrderStatusUseCase.byId(id, status);
  }

  updateStatusByCode(orderCode: string, status: order_status) {
    return this.updateOrderStatusUseCase.byCode(orderCode, status);
  }

  updatePaymentByCode(orderCode: string, dto: UpdateOrderPaymentDto) {
    return this.updateOrderPaymentUseCase.byCode(orderCode, dto);
  }

  updateCustomerInfoByCode(
    orderCode: string,
    dto: UpdateOrderCustomerInfoDto,
    actor: User,
  ) {
    return this.updateOrderCustomerInfoUseCase.execute(orderCode, dto, actor);
  }

  updateInvoiceNumber(
    orderCode: string,
    dto: UpdateInvoiceNumberDto,
    actor: User,
  ) {
    return this.updateInvoiceNumberUseCase.execute(orderCode, dto, actor);
  }

  getStats() {
    return this.getOrderStatsUseCase.execute();
  }

  async sendConfirmationEmailByCode(orderCode: string) {
    const order = await this.getAdminOrderUseCase.byCode(orderCode);
    if (!order) {
      throw new NotFoundError('Order not found');
    }

    await this.orderNotificationService.sendOrderConfirmation(order.id);

    return {
      order_code: order.order_code,
      sent: true,
    };
  }

  sendInvoiceEmailByCode(orderCode: string, actor: User) {
    return this.sendOrderInvoiceEmailUseCase.execute(orderCode, actor);
  }

  hardDeleteByCode(orderCode: string) {
    return this.hardDeleteAdminOrderUseCase.execute(orderCode);
  }
}
