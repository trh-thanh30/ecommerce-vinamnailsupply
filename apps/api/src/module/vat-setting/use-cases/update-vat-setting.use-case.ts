import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { VatSettingDto } from '../dto/vat-setting.dto';
import {
  VatSettingRepository,
  type VatSettingUpdateData,
} from '../repository/vat-setting.repository';

@Injectable()
export class UpdateVatSettingUseCase {
  constructor(private readonly vatSettingRepository: VatSettingRepository) {}

  execute(dto: VatSettingDto) {
    const data: VatSettingUpdateData = {};

    if (dto.vat_enabled !== undefined) data.vat_enabled = dto.vat_enabled;
    if (dto.vat_rate !== undefined) {
      data.vat_rate = new Prisma.Decimal(
        Math.min(Math.max(Number(dto.vat_rate) || 0, 0), 100),
      );
    }
    if (dto.vat_label !== undefined) {
      data.vat_label = dto.vat_label.trim() || 'VAT';
    }
    if (dto.vat_included_label !== undefined) {
      data.vat_included_label = dto.vat_included_label.trim() || 'VAT included';
    }

    return this.vatSettingRepository.updateSetting(data);
  }
}
