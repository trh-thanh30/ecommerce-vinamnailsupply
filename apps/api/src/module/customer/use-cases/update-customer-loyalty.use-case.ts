import { Injectable } from '@nestjs/common';
import { Prisma, User } from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import { UpdateCustomerLoyaltyDto } from '../dto/update-customer-loyalty.dto';
import { CustomerRepository } from '../repositories/customer.repository';
import { assertAdminAccess } from './customer-business-rules';

@Injectable()
export class UpdateCustomerLoyaltyUseCase {
  constructor(private readonly customerRepository: CustomerRepository) {}

  async execute(dto: UpdateCustomerLoyaltyDto, currentUser: User) {
    assertAdminAccess(currentUser);

    const where: Prisma.CustomerWhereInput = {
      user_id: { not: null },
      ...(dto.all
        ? {}
        : {
            id: {
              in: dto.customer_ids ?? [],
            },
          }),
    };

    if (!dto.all && (!dto.customer_ids || dto.customer_ids.length === 0)) {
      throw new BadRequestError('At least one customer is required');
    }

    await this.customerRepository.updateLoyaltyEnabled(
      where,
      dto.loyalty_enabled,
    );

    return this.customerRepository.findLoyaltyEligible();
  }
}
