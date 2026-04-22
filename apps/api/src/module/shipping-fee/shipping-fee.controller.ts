import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { ShippingFeeService } from './shipping-fee.service';
import {
  CreateShippingFeeDto,
  UpdateShippingFeeDto,
} from './dto/shipping-fee.dto';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Shipping Fee')
@Controller('shipping-fees')
export class ShippingFeeController {
  constructor(private readonly shippingFeeService: ShippingFeeService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new shipping fee configuration' })
  create(@Body() createShippingFeeDto: CreateShippingFeeDto) {
    return this.shippingFeeService.create(createShippingFeeDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all shipping fee configurations' })
  findAll() {
    return this.shippingFeeService.findAll();
  }

  @Get('calc')
  @ApiOperation({
    summary:
      'Calculate shipping fee based on address, distance, and order total',
  })
  calculate(
    @Query('country') country?: string,
    @Query('area') area?: string,
    @Query('postalCode') postalCode?: string,
    @Query('distance') distance?: string,
    @Query('orderValue') orderValue?: string,
  ) {
    return this.shippingFeeService.calculateFee({
      country,
      area,
      postalCode,
      distance: distance ? parseFloat(distance) : undefined,
      orderValue: orderValue ? parseFloat(orderValue) : undefined,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single shipping fee configuration' })
  findOne(@Param('id') id: string) {
    return this.shippingFeeService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a shipping fee configuration' })
  update(
    @Param('id') id: string,
    @Body() updateShippingFeeDto: UpdateShippingFeeDto,
  ) {
    return this.shippingFeeService.update(id, updateShippingFeeDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a shipping fee configuration' })
  remove(@Param('id') id: string) {
    return this.shippingFeeService.remove(id);
  }
}
