import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { OrderService } from './order.service';
import {
  FilterParse,
  type FilterParseResult,
} from 'app/common/decorators/filter-parse.decorator';
import z from 'zod';
import {
  order_status,
  type User as CurrentUser,
  user_role,
} from '@prisma/client';
import { User } from 'app/common/decorators/user.decorator';
import { PaginatedResponse } from 'app/common/response';
import { OrderAdminService } from './order-admin.service';
import { Roles } from 'app/common/decorators/roles.decorator';

@Controller('order')
export class OrderController {
  constructor(
    private readonly orderService: OrderService,
    private readonly orderAdminService: OrderAdminService,
  ) {}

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
      schema: z.object({
        q: z.string().optional(),
        order_code: z.string().optional(),
        status: z.nativeEnum(order_status).optional(),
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

  @Get('admin/:id')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async findOneAdmin(@Param('id') id: string) {
    return this.orderAdminService.findOne(id);
  }

  @Patch('admin/:id/status')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: order_status,
  ) {
    return this.orderAdminService.updateStatus(id, status);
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
    @User() user: CurrentUser,
  ) {
    const { data, pagination } = await this.orderService.findAll(
      user.id,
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
  findOne(@Param('id') id: string, @User() user: CurrentUser) {
    return this.orderService.findOne(id, user.id);
  }
}
