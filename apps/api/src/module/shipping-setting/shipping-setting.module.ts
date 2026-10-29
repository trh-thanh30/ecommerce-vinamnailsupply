import { Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { ShippingSettingRepository } from './repositories/shipping-setting.repository';
import { ShippingSettingController } from './shipping-setting.controller';
import { ShippingSettingService } from './shipping-setting.service';
import { CreateShippingSettingUseCase } from './use-cases/create-shipping-setting.use-case';
import { DeleteShippingSettingUseCase } from './use-cases/delete-shipping-setting.use-case';
import { GetDefaultShippingSettingUseCase } from './use-cases/get-default-shipping-setting.use-case';
import { ListShippingSettingsUseCase } from './use-cases/list-shipping-settings.use-case';
import { SetDefaultShippingSettingUseCase } from './use-cases/set-default-shipping-setting.use-case';
import { UpdateShippingSettingUseCase } from './use-cases/update-shipping-setting.use-case';

@Module({
  controllers: [ShippingSettingController],
  providers: [
    PrismaService,
    ShippingSettingService,
    ShippingSettingRepository,
    ListShippingSettingsUseCase,
    GetDefaultShippingSettingUseCase,
    CreateShippingSettingUseCase,
    UpdateShippingSettingUseCase,
    DeleteShippingSettingUseCase,
    SetDefaultShippingSettingUseCase,
  ],
  exports: [ShippingSettingService],
})
export class ShippingSettingModule {}
