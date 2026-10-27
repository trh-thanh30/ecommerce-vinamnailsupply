import { Injectable } from '@nestjs/common';
import { ShippingSettingRepository } from '../repositories/shipping-setting.repository';

@Injectable()
export class SetDefaultShippingSettingUseCase {
  constructor(
    private readonly shippingSettingRepository: ShippingSettingRepository,
  ) {}

  async execute(id: string) {
    return this.shippingSettingRepository.transaction(async (tx) => {
      await this.shippingSettingRepository.findById(id, tx);
      await this.shippingSettingRepository.unsetDefaults(tx);
      return this.shippingSettingRepository.setDefault(id, tx);
    });
  }
}
