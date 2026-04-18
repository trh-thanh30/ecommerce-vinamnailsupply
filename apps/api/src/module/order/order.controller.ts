import { Body, Controller, Get, Param, Patch } from '@nestjs/common';

import { order_status, user_role } from '@prisma/client';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import {
  FilterParse,
  type FilterParseResult,
} from 'app/common/decorators/filter-parse.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
import { PaginatedResponse } from 'app/common/response';
import z from 'zod';
import { OrderAdminService } from './order-admin.service';
import { OrderService } from './order.service';

@Controller('order')
export class OrderController {
  constructor(
    private readonly orderService: OrderService,
    private readonly orderAdminService: OrderAdminService,
  ) {}

  @Get('admin/stats')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async getStatsAdmin() {
    return this.orderAdminService.getStats();
  }

  @Get('admin')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async findAllAdmin(
    @FilterParse({
      allowPagination: true,
      allowSorting: true,
      allowGetBetweenDate: true,
      defaultSortBy: 'created_at',
      defaultSort: 'desc',
      allowedSortBy: ['created_at', 'total_amount', 'status'],
      searchBy: ['order_code', 'receiver_name', 'receiver_phone'],
      searchKey: 'q',
      rangeFields: ['total_amount'],
      schema: z.object({
        q: z.string().optional(),
        order_code: z.string().optional(),
        status: z.nativeEnum(order_status).optional(),
        paymentStatus: z.string().optional(),
        paymentMethod: z.string().optional(),
        minItems: z.coerce.number().optional(),
        min_total_amount: z.coerce.number().optional(),
        max_total_amount: z.coerce.number().optional(),
      }),
    })
    query: FilterParseResult<any>,
  ) {
    const { data, pagination } = await this.orderAdminService.findAll(
      query.prismaQuery,
    );
    return PaginatedResponse.from(
      data,
      query.page,
      query.limit,
      pagination.total,
      'Orders retrieved successfully',
    );
  }

  @Get('admin/:order_code')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async findOneAdmin(@Param('order_code') order_code: string) {
    return this.orderAdminService.findOneByCode(order_code);
  }

  @Patch('admin/:order_code/status')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async updateStatus(
    @Param('order_code') order_code: string,
    @Body('status') status: order_status,
  ) {
    return this.orderAdminService.updateStatusByCode(order_code, status);
  }

  @Get()
  async findAll(
    @FilterParse({
      allowPagination: true,
      allowSorting: true,
      allowGetBetweenDate: true,
      defaultSortBy: 'created_at',
      defaultSort: 'desc',
      allowedSortBy: ['created_at'],
      searchBy: ['order_code', 'status'],
      searchKey: 'q',
      rangeFields: ['base_price'],
      schema: z.object({
        q: z.string().optional(),
        order_code: z.string().optional(),
        status: z.nativeEnum(order_status).optional(),
      }),
    })
    query: FilterParseResult<any>,
    @CurrentCustomerId() customerId: string,
  ) {
    const { data, pagination } = await this.orderService.findAll(
      customerId,
      query.prismaQuery,
    );
    return PaginatedResponse.from(
      data,
      query.page,
      query.limit,
      pagination.total,
      'Products retrieved successfully',
    );
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentCustomerId() customerId: string) {
    return this.orderService.findOne(id, customerId);
  }
}
