import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { user_role } from '@prisma/client';
import { Public } from 'app/common/decorators/public.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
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

  @Roles([user_role.ADMIN, user_role.STAFF])
  @Get()
  list() {
    return this.shippingSettingService.list();
  }

  @Public()
  @Get('default')
  getDefault() {
    return this.shippingSettingService.getDefault();
  }

  @Roles([user_role.ADMIN])
  @Post()
  create(@Body() dto: CreateShippingSettingDto) {
    return this.shippingSettingService.create(dto);
  }

  @Roles([user_role.ADMIN])
  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateShippingSettingDto) {
    return this.shippingSettingService.update(id, dto);
  }

  @Roles([user_role.ADMIN])
  @Post(':id/default')
  setDefault(@Param('id') id: string) {
    return this.shippingSettingService.setDefault(id);
  }

  @Roles([user_role.ADMIN])
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.shippingSettingService.remove(id);
  }
}
