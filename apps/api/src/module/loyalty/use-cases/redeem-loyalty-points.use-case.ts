import { Injectable } from '@nestjs/common';
import { Prisma, loyalty_transaction_type } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { RedeemLoyaltyPointsDto } from '../dto/loyalty.dto';
import { LoyaltyRepository } from '../repositories/loyalty.repository';
import { calculateRedemptionPreview } from './loyalty-calculator';

type RedeemCheckoutInput = {
  orderId: string;
  points: number;
  subtotal: number;
  shippingFee: number;
};

@Injectable()
export class RedeemLoyaltyPointsUseCase {
  constructor(private readonly loyaltyRepository: LoyaltyRepository) {}

  async execute(customerId: string, dto: RedeemLoyaltyPointsDto) {
    return this.loyaltyRepository.transaction(async (tx) => {
      const [setting, customer] = await Promise.all([
        this.loyaltyRepository.getSetting(tx),
        this.loyaltyRepository.findCustomerById(customerId, tx),
      ]);

      if (!customer) {
        throw new NotFoundError('Customer not found');
      }
      if (!setting.is_enabled) {
        throw new BadRequestError('Loyalty points are disabled');
      }
      if (!customer.user_id || !customer.loyalty_enabled) {
        throw new BadRequestError(
          'Loyalty points are not enabled for this customer',
        );
      }
      if (dto.points < setting.min_points_to_redeem) {
        throw new BadRequestError(
          `Minimum ${setting.min_points_to_redeem} points required to redeem`,
        );
      }
      if (customer.loyalty_points_balance < dto.points) {
        throw new BadRequestError('Insufficient loyalty points');
      }

      const ledger = await this.loyaltyRepository.createLedger(
        {
          customer_id: customerId,
          order_id: dto.order_id,
          type: loyalty_transaction_type.REDEEM,
          points: -dto.points,
          monetary_value: new Prisma.Decimal(dto.monetary_value),
          description: 'Redeemed at checkout',
        },
        tx,
      );

      const updatedCustomer =
        await this.loyaltyRepository.updateCustomerBalance(
          customerId,
          -dto.points,
          tx,
        );

      return {
        ledger,
        balance: updatedCustomer.loyalty_points_balance,
      };
    });
  }

  async redeemForCheckout(
    customerId: string,
    input: RedeemCheckoutInput,
    tx: Prisma.TransactionClient,
  ) {
    const [setting, customer, existingLedger] = await Promise.all([
      this.loyaltyRepository.getSetting(tx),
      this.loyaltyRepository.findCustomerById(customerId, tx),
      this.loyaltyRepository.findRedeemLedgerForOrder(input.orderId, tx),
    ]);

    if (existingLedger) {
      return {
        ledger: existingLedger,
        balance: customer?.loyalty_points_balance ?? 0,
      };
    }
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }
    if (!setting.is_enabled) {
      throw new BadRequestError('Loyalty points are disabled');
    }
    if (!customer.user_id || !customer.loyalty_enabled) {
      throw new BadRequestError(
        'Loyalty points are not enabled for this customer',
      );
    }
    if (input.points < setting.min_points_to_redeem) {
      throw new BadRequestError(
        `Minimum ${setting.min_points_to_redeem} points required to redeem`,
      );
    }
    if (customer.loyalty_points_balance < setting.min_points_to_redeem) {
      throw new BadRequestError(
        `Minimum ${setting.min_points_to_redeem} points required to redeem`,
      );
    }

    const preview = calculateRedemptionPreview({
      setting,
      requestedPoints: input.points,
      balance: customer.loyalty_points_balance,
      subtotal: input.subtotal,
      shippingFee: input.shippingFee,
    });

    if (preview.effective_points <= 0 || preview.discount_amount <= 0) {
      throw new BadRequestError(
        'No loyalty discount can be applied to this order',
      );
    }

    const ledger = await this.loyaltyRepository.createLedger(
      {
        customer_id: customerId,
        order_id: input.orderId,
        type: loyalty_transaction_type.REDEEM,
        points: -preview.effective_points,
        monetary_value: new Prisma.Decimal(preview.discount_amount),
        description: 'Redeemed at checkout',
      },
      tx,
    );

    const updatedCustomer = await this.loyaltyRepository.updateCustomerBalance(
      customerId,
      -preview.effective_points,
      tx,
    );

    return {
      ledger,
      balance: updatedCustomer.loyalty_points_balance,
      preview,
    };
  }
}
