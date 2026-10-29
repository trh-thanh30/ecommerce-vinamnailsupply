import { Injectable } from '@nestjs/common';
import { order_refund_status, order_refund_type } from '@prisma/client';
import { RetryRefundUseCase } from 'app/module/order-refund/use-cases/retry-refund.use-case';
import { FullRefundDto, PartialRefundDto } from './dto/order-refund.dto';
import { OrderRefundRepository } from './repositories/order-refund.repository';
import { ConfirmManualRefundUseCase } from './use-cases/confirm-manual-refund.use-case';
import { ListOrderRefundStatsUseCase } from './use-cases/list-order-refund-stats.use-case';
import { RefundOutOfStockUseCase } from './use-cases/refund-out-of-stock.use-case';

@Injectable()
export class OrderRefundService {
  constructor(
    private readonly refundOutOfStockUseCase: RefundOutOfStockUseCase,
    private readonly confirmManualRefundUseCase: ConfirmManualRefundUseCase,
    private readonly orderRefundRepository: OrderRefundRepository,
    private readonly retryRefundUseCase: RetryRefundUseCase,
    private readonly listOrderRefundStatsUseCase: ListOrderRefundStatsUseCase,
  ) {}

  fullOutOfStock(orderCode: string, dto: FullRefundDto, processedBy?: string) {
    return this.refundOutOfStockUseCase.fullByOrderCode(
      orderCode,
      dto,
      processedBy,
    );
  }

  partialOutOfStock(
    orderCode: string,
    dto: PartialRefundDto,
    processedBy?: string,
  ) {
    return this.refundOutOfStockUseCase.partialByOrderCode(
      orderCode,
      dto,
      processedBy,
    );
  }

  listByOrderCode(orderCode: string) {
    return this.refundOutOfStockUseCase.listByOrderCode(orderCode);
  }

  listAll(query: {
    page: number;
    limit: number;
    q?: string;
    status?: order_refund_status;
    refund_type?: order_refund_type;
    sort_by?: 'created_at' | 'refund_amount' | 'status' | 'refund_type';
    sort?: 'asc' | 'desc';
  }) {
    return this.refundOutOfStockUseCase.listAll(query);
  }

  getStats() {
    return this.listOrderRefundStatsUseCase.execute();
  }

  findByIdOrCode(refundIdOrCode: string) {
    return this.refundOutOfStockUseCase.findByIdOrCode(refundIdOrCode);
  }

  confirmManualRefund(refundId: string, confirmedBy: string) {
    return this.confirmManualRefundUseCase.execute(refundId, confirmedBy);
  }

  retryStripeRefund(refundIdOrCode: string) {
    return this.retryRefundUseCase.retryStripeRefund(refundIdOrCode);
  }

  listForCustomer(orderId: string, customerId: string) {
    return this.orderRefundRepository.listForCustomer(orderId, customerId);
  }
}
