import { Injectable } from '@nestjs/common';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { PreviewLoyaltyRedemptionDto } from '../dto/loyalty.dto';
import { LoyaltyRepository } from '../repositories/loyalty.repository';
import { calculateRedemptionPreview } from './loyalty-calculator';

@Injectable()
export class PreviewLoyaltyRedemptionUseCase {
  constructor(private readonly loyaltyRepository: LoyaltyRepository) {}

  async execute(customerId: string, dto: PreviewLoyaltyRedemptionDto) {
    const [setting, customer] = await Promise.all([
      this.loyaltyRepository.getSetting(),
      this.loyaltyRepository.findCustomerById(customerId),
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
    if (customer.loyalty_points_balance <= 0) {
      throw new BadRequestError('No loyalty points available to redeem');
    }
    if (customer.loyalty_points_balance < setting.min_points_to_redeem) {
      throw new BadRequestError(
        `Minimum ${setting.min_points_to_redeem} points required to redeem`,
      );
    }

    return calculateRedemptionPreview({
      setting,
      requestedPoints: dto.points,
      balance: customer.loyalty_points_balance,
      subtotal: dto.subtotal,
      shippingFee: dto.shipping_fee,
    });
  }
}
