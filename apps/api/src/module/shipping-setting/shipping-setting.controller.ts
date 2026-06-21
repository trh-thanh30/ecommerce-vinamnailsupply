import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { Permission } from 'app/common/authorization/permission.constants';
import { RequirePermissions } from 'app/common/decorators/permissions.decorator';
import { Public } from 'app/common/decorators/public.decorator';
import {
  CreateShippingSettingDto,
  UpdateShippingSettingDto,
} from './dto/shipping-setting.dto';
import { ShippingSettingService } from './shipping-setting.service';

@Controller('shipping-settings')
export class ShippingSettingController {
  constructor(
    private readonly shippingSettingService: ShippingSettingService,
  ) {}

  @RequirePermissions(Permission.SHIPPING_SETTINGS_READ)
  @Get()
  list() {
    return this.shippingSettingService.list();
  }

  @Public()
  @Get('default')
  getDefault() {
    return this.shippingSettingService.getDefault();
  }

  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  @Post()
  create(@Body() dto: CreateShippingSettingDto) {
    return this.shippingSettingService.create(dto);
  }

  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateShippingSettingDto) {
    return this.shippingSettingService.update(id, dto);
  }

  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  @Post(':id/default')
  setDefault(@Param('id') id: string) {
    return this.shippingSettingService.setDefault(id);
  }

  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.shippingSettingService.remove(id);
  }
}
