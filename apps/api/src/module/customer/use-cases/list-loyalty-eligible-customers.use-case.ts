import { Injectable } from '@nestjs/common';
import { User } from '@prisma/client';
import { CustomerRepository } from '../repositories/customer.repository';
import { assertAdminAccess } from './customer-business-rules';

@Injectable()
export class ListLoyaltyEligibleCustomersUseCase {
  constructor(private readonly customerRepository: CustomerRepository) {}

  execute(currentUser: User) {
    assertAdminAccess(currentUser);
    return this.customerRepository.findLoyaltyEligible();
  }
}
