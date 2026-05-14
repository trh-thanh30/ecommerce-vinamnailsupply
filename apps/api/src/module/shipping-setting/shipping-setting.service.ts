import { Injectable } from '@nestjs/common';
import {
  CreateShippingSettingDto,
  UpdateShippingSettingDto,
} from './dto/shipping-setting.dto';
import { CreateShippingSettingUseCase } from './use-cases/create-shipping-setting.use-case';
import { DeleteShippingSettingUseCase } from './use-cases/delete-shipping-setting.use-case';
import { GetDefaultShippingSettingUseCase } from './use-cases/get-default-shipping-setting.use-case';
import { ListShippingSettingsUseCase } from './use-cases/list-shipping-settings.use-case';
import { SetDefaultShippingSettingUseCase } from './use-cases/set-default-shipping-setting.use-case';
import { UpdateShippingSettingUseCase } from './use-cases/update-shipping-setting.use-case';

@Injectable()
export class ShippingSettingService {
  constructor(
    private readonly listShippingSettingsUseCase: ListShippingSettingsUseCase,
    private readonly getDefaultShippingSettingUseCase: GetDefaultShippingSettingUseCase,
    private readonly createShippingSettingUseCase: CreateShippingSettingUseCase,
    private readonly updateShippingSettingUseCase: UpdateShippingSettingUseCase,
    private readonly deleteShippingSettingUseCase: DeleteShippingSettingUseCase,
    private readonly setDefaultShippingSettingUseCase: SetDefaultShippingSettingUseCase,
  ) {}

  list() {
    return this.listShippingSettingsUseCase.execute();
  }

  getDefault() {
    return this.getDefaultShippingSettingUseCase.execute();
  }

  create(dto: CreateShippingSettingDto) {
    return this.createShippingSettingUseCase.execute(dto);
  }

  update(id: string, dto: UpdateShippingSettingDto) {
    return this.updateShippingSettingUseCase.execute(id, dto);
  }

  remove(id: string) {
    return this.deleteShippingSettingUseCase.execute(id);
  }

  setDefault(id: string) {
    return this.setDefaultShippingSettingUseCase.execute(id);
  }
}
