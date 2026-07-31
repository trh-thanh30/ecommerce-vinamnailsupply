import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { user_role } from '@prisma/client';
import { Public } from 'app/common/decorators/public.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
import {
  CreateCodPostcodeDto,
  CreateShippingCarrierDto,
  CreateShippingRateDto,
  CreateShippingServiceDto,
  CreateShippingZoneDto,
  UpdateCodPostcodeDto,
  UpdateShippingCarrierDto,
  UpdateShippingRateDto,
  UpdateShippingServiceDto,
  UpdateShippingZoneDto,
} from './dto/shipping-config.dto';
import { GetShippingQuoteDto } from './dto/shipping-quote.dto';
import { ShippingService } from './shipping-fee.service';

@ApiTags('Shipping')
@Controller('shipping')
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

  @Get('cod-postcodes')
  @Roles([user_role.ADMIN])
  findCodPostcodes() {
    return this.shippingService.findCodPostcodes();
  }

  @Public()
  @Get('cod-postcodes/available')
  findAvailableCodPostcodes() {
    return this.shippingService.findAvailableCodPostcodes();
  }

  @Post('cod-postcodes')
  @Roles([user_role.ADMIN])
  createCodPostcode(@Body() dto: CreateCodPostcodeDto) {
    return this.shippingService.createCodPostcode(dto);
  }

  @Put('cod-postcodes/:id')
  @Roles([user_role.ADMIN])
  updateCodPostcode(
    @Param('id') id: string,
    @Body() dto: UpdateCodPostcodeDto,
  ) {
    return this.shippingService.updateCodPostcode(id, dto);
  }

  @Delete('cod-postcodes/:id')
  @Roles([user_role.ADMIN])
  removeCodPostcode(@Param('id') id: string) {
    return this.shippingService.removeCodPostcode(id);
  }

  @Get('cod-postcodes/check')
  @Roles([user_role.ADMIN])
  async checkCodPostcode(@Query('postcode') postcode: string) {
    return { available: await this.shippingService.isCodAvailable(postcode) };
  }

  @Get('zones')
  findZones() {
    return this.shippingService.findZones();
  }

  @Post('zones')
  createZone(@Body() dto: CreateShippingZoneDto) {
    return this.shippingService.createZone(dto);
  }

  @Put('zones/:id')
  updateZone(@Param('id') id: string, @Body() dto: UpdateShippingZoneDto) {
    return this.shippingService.updateZone(id, dto);
  }

  @Delete('zones/:id')
  removeZone(@Param('id') id: string) {
    return this.shippingService.removeZone(id);
  }

  @Get('carriers')
  findCarriers() {
    return this.shippingService.findCarriers();
  }

  @Post('carriers')
  createCarrier(@Body() dto: CreateShippingCarrierDto) {
    return this.shippingService.createCarrier(dto);
  }

  @Put('carriers/:id')
  updateCarrier(
    @Param('id') id: string,
    @Body() dto: UpdateShippingCarrierDto,
  ) {
    return this.shippingService.updateCarrier(id, dto);
  }

  @Delete('carriers/:id')
  removeCarrier(@Param('id') id: string) {
    return this.shippingService.removeCarrier(id);
  }

  @Get('services')
  findServices() {
    return this.shippingService.findServices();
  }

  @Post('services')
  createService(@Body() dto: CreateShippingServiceDto) {
    return this.shippingService.createService(dto);
  }

  @Put('services/:id')
  updateService(
    @Param('id') id: string,
    @Body() dto: UpdateShippingServiceDto,
  ) {
    return this.shippingService.updateService(id, dto);
  }

  @Delete('services/:id')
  removeService(@Param('id') id: string) {
    return this.shippingService.removeService(id);
  }

  @Get('rates')
  findRates() {
    return this.shippingService.findRates();
  }

  @Post('rates')
  createRate(@Body() dto: CreateShippingRateDto) {
    return this.shippingService.createRate(dto);
  }

  @Put('rates/:id')
  updateRate(@Param('id') id: string, @Body() dto: UpdateShippingRateDto) {
    return this.shippingService.updateRate(id, dto);
  }

  @Delete('rates/:id')
  removeRate(@Param('id') id: string) {
    return this.shippingService.removeRate(id);
  }
}
