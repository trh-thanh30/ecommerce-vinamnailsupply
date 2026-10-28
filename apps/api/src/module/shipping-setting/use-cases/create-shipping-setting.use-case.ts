import { Injectable } from '@nestjs/common';
import { CreateShippingSettingDto } from '../dto/shipping-setting.dto';
import { ShippingSettingRepository } from '../repositories/shipping-setting.repository';

@Injectable()
export class CreateShippingSettingUseCase {
  constructor(
    private readonly shippingSettingRepository: ShippingSettingRepository,
  ) {}

  async execute(dto: CreateShippingSettingDto) {
    return this.shippingSettingRepository.transaction(async (tx) => {
      const count = await this.shippingSettingRepository.count(tx);
      const shouldBeDefault = dto.is_default === true || count === 0;

      if (shouldBeDefault) {
        await this.shippingSettingRepository.unsetDefaults(tx);
      }

      return this.shippingSettingRepository.create(
        { ...dto, is_default: shouldBeDefault },
        tx,
      );
    });
  }
}
