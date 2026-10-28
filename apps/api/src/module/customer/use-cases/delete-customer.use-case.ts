import { Injectable } from '@nestjs/common';
import { User } from '@prisma/client';
import { CustomerRepository } from '../repositories/customer.repository';
import {
  assertAdminAccess,
  assertCustomerExists,
} from './customer-business-rules';

@Injectable()
export class DeleteCustomerUseCase {
  constructor(private readonly customerRepository: CustomerRepository) {}

  async execute(id: string, currentUser: User) {
    assertAdminAccess(currentUser);

    const customer = assertCustomerExists(
      await this.customerRepository.findById(id),
    );

    return this.customerRepository.delete(customer.id);
  }
}
