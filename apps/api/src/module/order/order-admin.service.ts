import { Injectable } from '@nestjs/common';
import { order_status } from '@prisma/client';
import { GetAdminOrderUseCase } from './use-cases/get-admin-order.use-case';
import { GetOrderStatsUseCase } from './use-cases/get-order-stats.use-case';
import { ListAdminOrdersUseCase } from './use-cases/list-admin-orders.use-case';
import { UpdateOrderStatusUseCase } from './use-cases/update-order-status.use-case';
import { OrderNotificationService } from './order-notification.service';
import { NotFoundError } from 'app/common/response';

@Injectable()
export class OrderAdminService {
  constructor(
    private readonly listAdminOrdersUseCase: ListAdminOrdersUseCase,
    private readonly getAdminOrderUseCase: GetAdminOrderUseCase,
    private readonly updateOrderStatusUseCase: UpdateOrderStatusUseCase,
    private readonly getOrderStatsUseCase: GetOrderStatsUseCase,
    private readonly orderNotificationService: OrderNotificationService,
  ) {}

  findAll(query: {
    where: Record<string, any>;
    skip: number;
    take: number;
    orderBy: Record<string, 'asc' | 'desc'>[];
  }) {
    return this.listAdminOrdersUseCase.execute(query);
  }

  findOne(id: string) {
    return this.getAdminOrderUseCase.byId(id);
  }

  findOneByCode(orderCode: string) {
    return this.getAdminOrderUseCase.byCode(orderCode);
  }

  updateStatus(id: string, status: order_status) {
    return this.updateOrderStatusUseCase.byId(id, status);
  }

  updateStatusByCode(orderCode: string, status: order_status) {
    return this.updateOrderStatusUseCase.byCode(orderCode, status);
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
}
