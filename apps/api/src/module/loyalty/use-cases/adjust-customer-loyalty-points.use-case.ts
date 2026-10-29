import { Injectable } from '@nestjs/common';
import { loyalty_transaction_type } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { AdjustLoyaltyPointsDto } from '../dto/loyalty.dto';
import { LoyaltyRepository } from '../repositories/loyalty.repository';

@Injectable()
export class AdjustCustomerLoyaltyPointsUseCase {
  constructor(private readonly loyaltyRepository: LoyaltyRepository) {}

  async execute(customerId: string, dto: AdjustLoyaltyPointsDto) {
    if (dto.points === 0) {
      throw new BadRequestError('Adjustment points cannot be zero');
    }

    return this.loyaltyRepository.transaction(async (tx) => {
      const customer = await this.loyaltyRepository.findCustomerById(
        customerId,
        tx,
      );
      if (!customer) {
        throw new NotFoundError('Customer not found');
      }

      const nextBalance = customer.loyalty_points_balance + dto.points;
      if (nextBalance < 0) {
        throw new BadRequestError('Loyalty balance cannot become negative');
      }

      const ledger = await this.loyaltyRepository.createLedger(
        {
          customer_id: customerId,
          type: loyalty_transaction_type.ADJUST,
          points: dto.points,
          remaining_points: dto.points > 0 ? dto.points : null,
          description: dto.description ?? 'Manual loyalty points adjustment',
          expires_at: dto.expires_at ? new Date(dto.expires_at) : null,
          metadata: dto.metadata ?? undefined,
        },
        tx,
      );

      const updatedCustomer =
        await this.loyaltyRepository.updateCustomerBalance(
          customerId,
          dto.points,
          tx,
        );

      return {
        ledger,
        balance: updatedCustomer.loyalty_points_balance,
      };
    });
  }
}
