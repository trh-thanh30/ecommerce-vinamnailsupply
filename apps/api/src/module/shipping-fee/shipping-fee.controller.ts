import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Permission } from 'app/common/authorization/permission.constants';
import { RequirePermissions } from 'app/common/decorators/permissions.decorator';
import { Public } from 'app/common/decorators/public.decorator';
import {
  CreateShippingCarrierDto,
  CreateShippingRateDto,
  CreateShippingServiceDto,
  CreateShippingZoneDto,
  UpdateShippingCarrierDto,
  UpdateShippingRateDto,
  UpdateShippingServiceDto,
  UpdateShippingZoneDto,
} from './dto/shipping-config.dto';
import { GetShippingQuoteDto } from './dto/shipping-quote.dto';
import { ShippingService } from './shipping-fee.service';

@ApiTags('Shipping')
@Controller('shipping')
@RequirePermissions(Permission.SHIPPING_SETTINGS_READ)
export class ShippingController {
  constructor(private readonly shippingService: ShippingService) {}

  @Public()
  @Post('quote')
  @ApiOperation({
    summary: 'Get UK shipping quote by postcode, parcel type, and cart items',
  })
  getQuote(@Body() dto: GetShippingQuoteDto): Promise<any> {
    return this.shippingService.getShippingQuote(
      dto.postcode,
      dto.cartItems,
      dto.subtotal,
    );
  }

  @Get('zones')
  findZones() {
    return this.shippingService.findZones();
  }

  @Post('zones')
  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  createZone(@Body() dto: CreateShippingZoneDto) {
    return this.shippingService.createZone(dto);
  }

  @Put('zones/:id')
  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  updateZone(@Param('id') id: string, @Body() dto: UpdateShippingZoneDto) {
    return this.shippingService.updateZone(id, dto);
  }

  @Delete('zones/:id')
  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  removeZone(@Param('id') id: string) {
    return this.shippingService.removeZone(id);
  }

  @Get('carriers')
  findCarriers() {
    return this.shippingService.findCarriers();
  }

  @Post('carriers')
  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  createCarrier(@Body() dto: CreateShippingCarrierDto) {
    return this.shippingService.createCarrier(dto);
  }

  @Put('carriers/:id')
  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  updateCarrier(
    @Param('id') id: string,
    @Body() dto: UpdateShippingCarrierDto,
  ) {
    return this.shippingService.updateCarrier(id, dto);
  }

  @Delete('carriers/:id')
  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  removeCarrier(@Param('id') id: string) {
    return this.shippingService.removeCarrier(id);
  }

  @Get('services')
  findServices() {
    return this.shippingService.findServices();
  }

  @Post('services')
  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  createService(@Body() dto: CreateShippingServiceDto) {
    return this.shippingService.createService(dto);
  }

  @Put('services/:id')
  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  updateService(
    @Param('id') id: string,
    @Body() dto: UpdateShippingServiceDto,
  ) {
    return this.shippingService.updateService(id, dto);
  }

  @Delete('services/:id')
  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  removeService(@Param('id') id: string) {
    return this.shippingService.removeService(id);
  }

  @Get('rates')
  findRates() {
    return this.shippingService.findRates();
  }

  @Post('rates')
  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  createRate(@Body() dto: CreateShippingRateDto) {
    return this.shippingService.createRate(dto);
  }

  @Put('rates/:id')
  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  updateRate(@Param('id') id: string, @Body() dto: UpdateShippingRateDto) {
    return this.shippingService.updateRate(id, dto);
  }

  @Delete('rates/:id')
  @RequirePermissions(Permission.SHIPPING_SETTINGS_UPDATE)
  removeRate(@Param('id') id: string) {
    return this.shippingService.removeRate(id);
  }
}
