import { Injectable } from '@nestjs/common';
import { ConflictError } from 'app/common/response';
import { CreateOfflineCustomerDto } from '../dto/create-offline-customer.dto';
import { CustomerRepository } from '../repository/customer.repository';

@Injectable()
export class CreateOfflineCustomerUseCase {
  constructor(private readonly customerRepository: CustomerRepository) {}

  async execute(dto: CreateOfflineCustomerDto) {
    const [existingCustomer, existingUser] = await Promise.all([
      this.customerRepository.findCustomerByEmailOrPhone(dto.email, dto.phone),
      this.customerRepository.findUserByEmailOrPhone(dto.email, dto.phone),
    ]);

    if (existingCustomer || existingUser) {
      throw new ConflictError('Email or phone already exists');
    }

    return this.customerRepository.createOfflineCustomer(dto);
  }
}
