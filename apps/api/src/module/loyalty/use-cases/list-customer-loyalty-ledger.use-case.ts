import { Injectable } from '@nestjs/common';
import { LoyaltyLedgerQueryDto } from '../dto/loyalty.dto';
import { LoyaltyRepository } from '../repositories/loyalty.repository';

@Injectable()
export class ListCustomerLoyaltyLedgerUseCase {
  constructor(private readonly loyaltyRepository: LoyaltyRepository) {}

  async execute(customerId: string, query: LoyaltyLedgerQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const [data, total] = await this.loyaltyRepository.listLedger({
      customerId,
      skip: (page - 1) * limit,
      take: limit,
      type: query.type,
    });

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
