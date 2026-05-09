import { Injectable } from '@nestjs/common';
import { LoyaltyRepository } from '../repository/loyalty.repository';

@Injectable()
export class GetLoyaltySettingUseCase {
  constructor(private readonly loyaltyRepository: LoyaltyRepository) {}

  execute() {
    return this.loyaltyRepository.getSetting();
  }
}
