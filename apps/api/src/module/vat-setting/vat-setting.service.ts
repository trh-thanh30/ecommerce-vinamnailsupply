import { Injectable } from '@nestjs/common';
import { VatSettingDto } from './dto/vat-setting.dto';
import { GetVatSettingUseCase } from './use-cases/get-vat-setting.use-case';
import { UpdateVatSettingUseCase } from './use-cases/update-vat-setting.use-case';

@Injectable()
export class VatSettingService {
  constructor(
    private readonly getVatSettingUseCase: GetVatSettingUseCase,
    private readonly updateVatSettingUseCase: UpdateVatSettingUseCase,
  ) {}

  getSetting() {
    return this.getVatSettingUseCase.execute();
  }

  updateSetting(dto: VatSettingDto) {
    return this.updateVatSettingUseCase.execute(dto);
  }
}
