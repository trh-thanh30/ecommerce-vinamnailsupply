import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  customer_tier,
  order_status,
  type User as UserEntity,
} from '@prisma/client';
import { Permission } from 'app/common/authorization/permission.constants';
import { RequirePermissions } from 'common/decorators/permissions.decorator';
import { User } from 'app/common/decorators/user.decorator';
import {
  FilterParse,
  type FilterParseResult,
} from 'common/decorators/filter-parse.decorator';
import { PaginatedResponse } from 'common/response';
import z from 'zod';
import { CustomerService } from './customer.service';
import { ChangeCustomerPasswordDto } from './dto/change-customer-password.dto';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { CreateOfflineCustomerDto } from './dto/create-offline-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { UpdateCustomerLoyaltyDto } from './dto/update-customer-loyalty.dto';

@Controller('customer')
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  @Post('offline')
  @RequirePermissions(Permission.CUSTOMER_CREATE)
  createOffline(@Body() dto: CreateOfflineCustomerDto) {
    return this.customerService.createOffline(dto);
  }

  @Post()
  @RequirePermissions(Permission.CUSTOMER_CREATE)
  create(@Body() createCustomerDto: CreateCustomerDto) {
    return this.customerService.create(createCustomerDto);
  }

  @Get()
  @RequirePermissions(Permission.CUSTOMER_READ)
  async findAll(
    @FilterParse({
      allowPagination: true,
      allowSorting: true,
      defaultSortBy: 'created_at',
      defaultSort: 'desc',
      allowedSortBy: ['created_at', 'email', 'username', 'phone', 'full_name'],
      searchBy: ['email', 'username', 'phone'],
      searchKey: 'q',
      schema: z.object({
        q: z.string().optional(),
        customer_role: z.nativeEnum(customer_tier).optional(),
        customer_tier: z.nativeEnum(customer_tier).optional(),
      }),
    })
    query: FilterParseResult<any>,
    @User() user: UserEntity,
  ) {
    const { data, pagination } = await this.customerService.findAll(
      query.prismaQuery,
      user,
    );

    return PaginatedResponse.from(
      data,
      query.page,
      query.limit,
      pagination.total,
      'Customers retrieved successfully',
    );
  }

  @Get('loyalty/eligible')
  @RequirePermissions(Permission.CUSTOMER_READ)
  findLoyaltyEligible(@User() user: UserEntity) {
    return this.customerService.findLoyaltyEligible(user);
  }

  @Patch('loyalty/enabled')
  @RequirePermissions(Permission.CUSTOMER_MANAGE_LOYALTY)
  updateLoyaltyEnabled(
    @Body() dto: UpdateCustomerLoyaltyDto,
    @User() user: UserEntity,
  ) {
    return this.customerService.updateLoyaltyEnabled(dto, user);
  }

  @Get(':id')
  @RequirePermissions(Permission.CUSTOMER_READ)
  findOne(@Param('id') id: string, @User() user: UserEntity) {
    return this.customerService.findOne(id, user);
  }

  @Get(':id/orders')
  @RequirePermissions(Permission.CUSTOMER_READ)
  async findOrders(
    @Param('id') id: string,
    @FilterParse({
      allowPagination: true,
      allowSorting: true,
      defaultSortBy: 'created_at',
      defaultSort: 'desc',
      allowedSortBy: ['created_at', 'total_amount', 'status'],
      searchBy: ['order_code', 'receiver_name', 'receiver_phone'],
      searchKey: 'q',
      schema: z.object({
        q: z.string().optional(),
        status: z.nativeEnum(order_status).optional(),
      }),
    })
    query: FilterParseResult<any>,
    @User() user: UserEntity,
  ) {
    const { data, pagination } = await this.customerService.findOrders(
      id,
      query.prismaQuery,
      user,
    );

    return PaginatedResponse.from(
      data,
      query.page,
      query.limit,
      pagination.total,
      'Customer orders retrieved successfully',
    );
  }

  @Patch(':id')
  @RequirePermissions(Permission.CUSTOMER_UPDATE)
  update(
    @Param('id') id: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
    @User() user: UserEntity,
  ) {
    return this.customerService.update(id, updateCustomerDto, user);
  }

  @Patch(':id/password')
  @RequirePermissions(Permission.CUSTOMER_UPDATE_PASSWORD)
  changePassword(
    @Param('id') id: string,
    @Body() dto: ChangeCustomerPasswordDto,
    @User() user: UserEntity,
  ) {
    return this.customerService.changePassword(id, dto, user);
  }

  @Delete(':id')
  @RequirePermissions(Permission.CUSTOMER_DELETE)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string, @User() user: UserEntity) {
    return this.customerService.remove(id, user);
  }
}
