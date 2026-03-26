import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { AddressService } from './address.service';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';
import { User } from 'app/common/decorators/user.decorator';
import { type User as CurrentUser } from '@prisma/client';
import { Query } from '@nestjs/common';
import { Public } from 'app/common/decorators/public.decorator';

@Controller('address')
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  @Public()
  @Get('search')
  search(@Query('q') q: string) {
    return this.addressService.searchAddress(q);
  }

  @Post()
  create(
    @Body() createAddressDto: CreateAddressDto,
    @User() user: CurrentUser,
  ) {
    return this.addressService.create(user.id, createAddressDto);
  }

  @Get()
  listUserAddresses(@User() user: CurrentUser) {
    return this.addressService.listUserAddresses(user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.addressService.findById(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateAddressDto: UpdateAddressDto) {
    return this.addressService.update(id, updateAddressDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.addressService.delete(id);
  }
}
