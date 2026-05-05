import { Injectable } from '@nestjs/common';
import { Prisma, loyalty_transaction_type } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { RedeemLoyaltyPointsDto } from '../dto/loyalty.dto';
import { LoyaltyRepository } from '../repository/loyalty.repository';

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
}
