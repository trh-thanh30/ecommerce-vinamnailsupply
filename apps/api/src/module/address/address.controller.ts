import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import {
  FilterParse,
  type FilterParseResult,
} from 'app/common/decorators/filter-parse.decorator';
import { Public } from 'app/common/decorators/public.decorator';
import { PaginatedResponse } from 'app/common/response';
import z from 'zod';
import { AddressService } from './address.service';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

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
  async listCustomerAddresses(
    @CurrentCustomerId() customerId: string,
    @FilterParse({
      allowPagination: true,
      allowSorting: true,
      allowGetBetweenDate: true,
      defaultSortBy: 'created_at',
      defaultSort: 'desc',
      allowedSortBy: [
        'created_at',
        'updated_at',
        'first_name',
        'last_name',
        'city',
        'country',
        'is_default',
      ],
      searchBy: [
        'email',
        'receiver_name',
        'first_name',
        'last_name',
        'phone',
        'address_line1',
        'address_line2',
        'city',
        'state',
        'postal_code',
        'country',
      ],
      searchKey: 'q',
      schema: z.object({
        q: z.string().optional(),
        email: z.string().optional(),
        phone: z.string().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
        country: z.string().optional(),
        is_default: z.preprocess((value) => {
          if (value === undefined || value === '') return undefined;
          return value === true || value === 'true';
        }, z.boolean().optional()),
      }),
    })
    query: FilterParseResult<any>,
  ) {
    const { data, pagination } =
      await this.addressService.listCustomerAddresses(
        customerId,
        query.prismaQuery,
      );

    return PaginatedResponse.from(
      data,
      query.page,
      query.limit,
      pagination.total,
      'Addresses retrieved successfully',
    );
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
