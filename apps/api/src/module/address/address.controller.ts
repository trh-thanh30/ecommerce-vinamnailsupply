import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { AddressService } from './address.service';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import { Public } from 'app/common/decorators/public.decorator';

@Controller('address')
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  @Public()
  @Get('search')
  search(@Query('q') q: string) {
    return this.addressService.searchAddress(q);
  }

  @Public()
  @Post()
  create(
    @Body() createAddressDto: CreateAddressDto,
    @CurrentCustomerId() customerId: string,
  ) {
    return this.addressService.create(customerId, createAddressDto);
  }

  @Public()
  @Get()
  listCustomerAddresses(@CurrentCustomerId() customerId: string) {
    return this.addressService.listCustomerAddresses(customerId);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.addressService.findById(id);
  }

  @Public()
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateAddressDto: UpdateAddressDto) {
    return this.addressService.update(id, updateAddressDto);
  }

  @Public()
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.addressService.delete(id);
  }
}
