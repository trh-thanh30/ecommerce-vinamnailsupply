import { BadRequestException, Injectable } from '@nestjs/common';
import { ShippingSettingRepository } from '../repositories/shipping-setting.repository';

@Injectable()
export class DeleteShippingSettingUseCase {
  constructor(
    private readonly shippingSettingRepository: ShippingSettingRepository,
  ) {}

  async execute(id: string) {
    return this.shippingSettingRepository.transaction(async (tx) => {
      const setting = await this.shippingSettingRepository.findById(id, tx);
      const count = await this.shippingSettingRepository.count(tx);

      if (count <= 1) {
        throw new BadRequestException(
          'At least one shipping setting must remain',
        );
      }

      await this.shippingSettingRepository.remove(id, tx);

      if (setting.is_default) {
        const next = await this.shippingSettingRepository.findFirst(tx);
        if (next) await this.shippingSettingRepository.setDefault(next.id, tx);
      }

      return { success: true };
    });
  }
}
