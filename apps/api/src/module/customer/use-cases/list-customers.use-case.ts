import { Injectable } from '@nestjs/common';
import { User } from '@prisma/client';
import { CustomerListQuery } from '../customer.types';
import { CustomerRepository } from '../repositories/customer.repository';
import { assertAdminAccess } from './customer-business-rules';

@Injectable()
export class ListCustomersUseCase {
  constructor(private readonly customerRepository: CustomerRepository) {}

  execute(query: CustomerListQuery, currentUser: User) {
    assertAdminAccess(currentUser);
    return this.customerRepository.findMany(query);
  }
}
