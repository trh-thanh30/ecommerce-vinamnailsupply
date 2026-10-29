import { Injectable } from '@nestjs/common';
import { ShippingSettingRepository } from '../repositories/shipping-setting.repository';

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
          free_shipping_min_order_value: 150,
          regular_shipping_enabled: true,
          regular_shipping_fee: 8,
          regular_free_shipping_min_order_value: 150,
          combine_regular_fee_with_measured: false,
          liquid_shipping_enabled: true,
          liquid_shipping_fee_per_package: 8,
          liquid_units_per_package: 4,
          is_default: true,
        },
        tx,
      );
    });
  }
}
