import { Injectable } from '@nestjs/common';
import { clampSuggestionLimit } from '../manual-order.mapper';
import { ManualOrderRepository } from '../repository/manual-order.repository';

@Injectable()
export class SearchManualOrderCustomersUseCase {
  constructor(private readonly manualOrderRepository: ManualOrderRepository) {}

  async execute(q: string, limit = 8) {
    const query = q.trim();

    if (!query) {
      return [];
    }

    const customers = await this.manualOrderRepository.searchCustomers(
      query,
      clampSuggestionLimit(limit),
    );

    return customers.map((customer) => {
      const address = customer.addresses[0];
      return {
        id: customer.id,
        name: customer.user?.full_name || customer.username,
        email: customer.email,
        phone: customer.phone,
        customer_tier: customer.customer_tier,
        is_offline: !customer.user_id,
        address_id: address?.id ?? null,
        address: address?.address_line1 || '',
        postcode: address?.postal_code || '',
        address_line1: address?.address_line1 || '',
        address_line2: address?.address_line2 || null,
        city: address?.city || '',
        state: address?.state || null,
        country: address?.country || 'United Kingdom',
        postal_code: address?.postal_code || '',
      };
    });
  }
}
