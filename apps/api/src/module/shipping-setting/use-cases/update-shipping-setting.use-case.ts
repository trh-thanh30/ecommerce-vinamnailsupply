import { Injectable } from '@nestjs/common';
import { UpdateShippingSettingDto } from '../dto/shipping-setting.dto';
import { ShippingSettingRepository } from '../repositories/shipping-setting.repository';

@Injectable()
export class UpdateShippingSettingUseCase {
  constructor(
    private readonly shippingSettingRepository: ShippingSettingRepository,
  ) {}

  async execute(id: string, dto: UpdateShippingSettingDto) {
    return this.shippingSettingRepository.transaction(async (tx) => {
      await this.shippingSettingRepository.findById(id, tx);

      if (dto.is_default === true) {
        await this.shippingSettingRepository.unsetDefaults(tx);
      }

      const updated = await this.shippingSettingRepository.update(id, dto, tx);
      const defaultSetting =
        await this.shippingSettingRepository.findDefault(tx);

      if (!defaultSetting) {
        return this.shippingSettingRepository.setDefault(updated.id, tx);
      }

      return updated;
    });
  }
}
