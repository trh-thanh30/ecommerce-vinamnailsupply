import { Injectable } from '@nestjs/common';
import { BadRequestError, ConflictError } from 'app/common/response';
import { CreateOfflineCustomerDto } from '../dto/create-offline-customer.dto';
import { CustomerRepository } from '../repositories/customer.repository';

@Injectable()
export class CreateOfflineCustomerUseCase {
  constructor(private readonly customerRepository: CustomerRepository) {}

  async execute(dto: CreateOfflineCustomerDto) {
    this.validateOptionalAddress(dto);

    const [existingCustomer, existingUser] = await Promise.all([
      this.customerRepository.findCustomerByEmailOrPhone(dto.email, dto.phone),
      this.customerRepository.findUserByEmailOrPhone(dto.email, dto.phone),
    ]);

    if (existingCustomer || existingUser) {
      throw new ConflictError('Email or phone already exists');
    }

    return this.customerRepository.createOfflineCustomer(dto);
  }

  private validateOptionalAddress(dto: CreateOfflineCustomerDto) {
    const addressCoreFields = [dto.address, dto.city, dto.postcode];
    const hasAnyAddress = addressCoreFields.some((value) => value?.trim());

    if (!hasAnyAddress) return;

    const addressFields = [dto.address, dto.city, dto.country, dto.postcode];
    const hasCompleteAddress = addressFields.every((value) => value?.trim());
    if (!hasCompleteAddress) {
      throw new BadRequestError(
        'Address line 1, city, country, and postcode are required when saving a customer address',
      );
    }
  }
}
