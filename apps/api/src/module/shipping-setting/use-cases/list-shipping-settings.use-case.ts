import { Injectable } from '@nestjs/common';
import { ShippingSettingRepository } from '../repositories/shipping-setting.repository';

@Injectable()
export class ListShippingSettingsUseCase {
  constructor(
    private readonly shippingSettingRepository: ShippingSettingRepository,
  ) {}

  execute() {
    return this.shippingSettingRepository.list();
  }
}
