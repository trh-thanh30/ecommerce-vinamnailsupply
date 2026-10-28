import { Injectable } from '@nestjs/common';
import {
  Prisma,
  loyalty_transaction_type,
  order_status,
  payment_method,
  payment_status,
} from '@prisma/client';
import { NotFoundError } from 'app/common/response';
import { LoyaltyRepository } from '../repositories/loyalty.repository';
import {
  calculateEarnedPoints,
  calculatePointExpiry,
} from './loyalty-calculator';

@Injectable()
export class AwardOrderLoyaltyPointsUseCase {
  constructor(private readonly loyaltyRepository: LoyaltyRepository) {}

  async execute(orderId: string) {
    return this.loyaltyRepository.transaction(async (tx) => {
      const [setting, order, existingLedger] = await Promise.all([
        this.loyaltyRepository.getSetting(tx),
        this.loyaltyRepository.findOrderForAward(orderId, tx),
        this.loyaltyRepository.findEarnLedgerForOrder(orderId, tx),
      ]);

      if (!order) {
        throw new NotFoundError('Order not found');
      }
      if (existingLedger) {
        return existingLedger;
      }
      if (!setting.is_enabled) {
        return null;
      }
      if (!order.customer_id) {
        return null;
      }

      const customer = await this.loyaltyRepository.findCustomerById(
        order.customer_id,
        tx,
      );
      if (!customer?.user_id || !customer.loyalty_enabled) {
        return null;
      }

      const latestPayment = order.payments[0];
      const isCodOrder =
        latestPayment?.payment_method === payment_method.CASH_ON_DELIVERY;
      const allowedStatuses: order_status[] = isCodOrder
        ? [
            order_status.PENDING,
            order_status.CONFIRMED,
            order_status.PROCESSING,
            order_status.SHIPPING,
            order_status.DELIVERED,
          ]
        : [
            order_status.CONFIRMED,
            order_status.PROCESSING,
            order_status.SHIPPING,
            order_status.DELIVERED,
          ];

      if (!allowedStatuses.includes(order.status)) {
        return null;
      }
      if (
        setting.award_after_payment &&
        !(
          latestPayment?.status === payment_status.PAID ||
          latestPayment?.payment_method === payment_method.CASH_ON_DELIVERY
        )
      ) {
        return null;
      }

      const points = calculateEarnedPoints(Number(order.total_amount), setting);
      if (points <= 0) {
        return null;
      }

      const ledger = await this.loyaltyRepository.createLedger(
        {
          customer_id: order.customer_id,
          order_id: order.id,
          type: loyalty_transaction_type.EARN,
          points,
          remaining_points: points,
          monetary_value: new Prisma.Decimal(
            points * Number(setting.point_value),
          ),
          description: `Earned from order ${order.order_code}`,
          expires_at: calculatePointExpiry(setting),
        },
        tx,
      );

      await this.loyaltyRepository.updateCustomerBalance(
        order.customer_id,
        points,
        tx,
      );

      return ledger;
    });
  }
}
