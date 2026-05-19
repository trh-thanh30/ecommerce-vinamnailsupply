import { Injectable } from '@nestjs/common';
import { VatSettingRepository } from '../repository/vat-setting.repository';

@Injectable()
export class GetVatSettingUseCase {
  constructor(private readonly vatSettingRepository: VatSettingRepository) {}

  execute() {
    return this.vatSettingRepository.getSetting();
  }
}
