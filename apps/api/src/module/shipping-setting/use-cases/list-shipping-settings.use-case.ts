import { Injectable } from '@nestjs/common';
import { ShippingSettingRepository } from '../repository/shipping-setting.repository';

@Injectable()
export class ListShippingSettingsUseCase {
  constructor(
    private readonly shippingSettingRepository: ShippingSettingRepository,
  ) {}

  execute() {
    return this.shippingSettingRepository.list();
  }
}
