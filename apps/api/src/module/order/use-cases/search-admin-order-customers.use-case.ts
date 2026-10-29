import { Injectable } from '@nestjs/common';
import { OrderAdminRepository } from '../repositories/order-admin.repository';

function clampSuggestionLimit(limit: number) {
  if (!Number.isFinite(limit)) return 8;
  return Math.min(Math.max(Math.floor(limit), 1), 20);
}

@Injectable()
export class SearchAdminOrderCustomersUseCase {
  constructor(private readonly orderAdminRepository: OrderAdminRepository) {}

  async execute(q: string, limit = 8) {
    const query = q.trim();

    if (!query) {
      return [];
    }

    const customers = await this.orderAdminRepository.searchCustomers(
      query,
      clampSuggestionLimit(limit),
    );

    return customers.map((customer) => {
      const defaultAddress = customer.addresses.find(
        (address) => address.is_default,
      );
      const defaultAddressSummary = defaultAddress
        ? [
            defaultAddress.address_line1,
            defaultAddress.address_line2,
            defaultAddress.city,
            defaultAddress.state,
            defaultAddress.country,
          ]
            .filter(Boolean)
            .join(', ')
        : '';

      return {
        id: customer.id,
        name: customer.user?.full_name || customer.username,
        email: customer.email,
        phone: customer.phone,
        customer_tier: customer.customer_tier,
        is_offline: !customer.user_id,
        address_count: customer._count.addresses,
        default_address_summary: defaultAddressSummary,
      };
    });
  }
}
