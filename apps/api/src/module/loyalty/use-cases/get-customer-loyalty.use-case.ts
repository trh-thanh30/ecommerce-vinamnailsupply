import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { LoyaltyRepository } from '../repositories/loyalty.repository';

@Injectable()
export class GetCustomerLoyaltyUseCase {
  constructor(private readonly loyaltyRepository: LoyaltyRepository) {}

  async execute(customerId: string) {
    const [setting, customer] = await Promise.all([
      this.loyaltyRepository.getSetting(),
      this.loyaltyRepository.findCustomerById(customerId),
    ]);

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    return {
      setting,
      balance: customer.loyalty_points_balance,
      is_enabled_for_customer: Boolean(
        customer.user_id && customer.loyalty_enabled,
      ),
    };
  }
}
