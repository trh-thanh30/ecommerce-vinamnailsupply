import { Body, Controller, Get, Put } from '@nestjs/common';
import { user_role } from '@prisma/client';
import { Public } from 'app/common/decorators/public.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
import { VatSettingDto } from './dto/vat-setting.dto';
import { VatSettingService } from './vat-setting.service';

@Controller('vat-settings')
export class VatSettingController {
  constructor(private readonly vatSettingService: VatSettingService) {}

  @Public()
  @Get('default')
  getDefault() {
    return this.vatSettingService.getSetting();
  }

  @Roles([user_role.ADMIN])
  @Put('default')
  updateDefault(@Body() dto: VatSettingDto) {
    return this.vatSettingService.updateSetting(dto);
  }
}
