import { Injectable } from '@nestjs/common';
import { OrderRepository } from '../repository/order.repository';

function clampSuggestionLimit(limit: number) {
  if (!Number.isFinite(limit)) return 8;
  return Math.min(Math.max(Math.floor(limit), 1), 20);
}

@Injectable()
export class SearchAdminOrderCustomersUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(q: string, limit = 8) {
    const query = q.trim();

    if (!query) {
      return [];
    }

    const customers = await this.orderRepository.searchCustomers(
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
        address: address
          ? [
              address.address_line1,
              address.address_line2,
              address.city,
              address.state,
              address.country,
            ]
              .filter(Boolean)
              .join(', ')
          : '',
        postcode: address?.postal_code ?? '',
        address_line1: address?.address_line1 ?? '',
        address_line2: address?.address_line2 ?? null,
        city: address?.city ?? '',
        state: address?.state ?? null,
        country: address?.country ?? 'United Kingdom',
        postal_code: address?.postal_code ?? '',
      };
    });
  }
}
