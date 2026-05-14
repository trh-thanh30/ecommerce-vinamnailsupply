import { Injectable } from '@nestjs/common';
import { ShippingSettingRepository } from '../repository/shipping-setting.repository';

@Injectable()
export class GetDefaultShippingSettingUseCase {
  constructor(
    private readonly shippingSettingRepository: ShippingSettingRepository,
  ) {}

  async execute() {
    return this.shippingSettingRepository.transaction(async (tx) => {
      const currentDefault =
        await this.shippingSettingRepository.findDefault(tx);
      if (currentDefault) return currentDefault;

      const first = await this.shippingSettingRepository.findFirst(tx);
      if (first) {
        return this.shippingSettingRepository.setDefault(first.id, tx);
      }

      return this.shippingSettingRepository.create(
        {
          name: 'Default free shipping',
          free_shipping_enabled: true,
          free_shipping_min_order_value: 50,
          is_default: true,
        },
        tx,
      );
    });
  }
}
