import { Injectable } from '@nestjs/common';
import { LoyaltyRepository } from '../repositories/loyalty.repository';

@Injectable()
export class GetLoyaltySettingUseCase {
  constructor(private readonly loyaltyRepository: LoyaltyRepository) {}

  execute() {
    return this.loyaltyRepository.getSetting();
  }
}
