import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  manual_order_status,
  user_role,
  type User as UserEntity,
} from '@prisma/client';
import {
  FilterParse,
  type FilterParseResult,
} from 'app/common/decorators/filter-parse.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
import { User } from 'app/common/decorators/user.decorator';
import { PaginatedResponse } from 'app/common/response';
import type { Response } from 'express';
import z from 'zod';
import {
  CreateManualOrderDto,
  UpdateManualOrderDto,
} from './dto/manual-order.dto';
import { ManualOrderService } from './manual-order.service';

@Controller('manual-orders')
@Roles([user_role.ADMIN, user_role.STAFF])
export class ManualOrderController {
  constructor(private readonly manualOrderService: ManualOrderService) {}

  @Get()
  async findAll(
    @FilterParse({
      allowPagination: true,
      allowSorting: true,
      allowGetBetweenDate: true,
      defaultSortBy: 'created_at',
      defaultSort: 'desc',
      allowedSortBy: ['created_at', 'invoice_date', 'total_amount', 'status'],
      searchBy: [
        'manual_order_code',
        'invoice_number',
        'receiver_name',
        'email',
        'receiver_phone',
      ],
      searchKey: 'q',
      rangeFields: ['total_amount'],
      schema: z.object({
        q: z.string().optional(),
        status: z.nativeEnum(manual_order_status).optional(),
        min_total_amount: z.coerce.number().optional(),
        max_total_amount: z.coerce.number().optional(),
      }),
    })
    query: FilterParseResult<any>,
  ) {
    const { data, pagination } = await this.manualOrderService.list(
      query.prismaQuery,
    );
    return PaginatedResponse.from(
      data,
      query.page,
      query.limit,
      pagination.total,
      'Manual orders retrieved successfully',
    );
  }

  @Get('suggest/customers')
  suggestCustomers(@Query('q') q = '', @Query('limit') limit?: string) {
    return this.manualOrderService.searchCustomers(q, Number(limit) || 8);
  }

  @Get('suggest/products')
  suggestProducts(
    @Query('q') q = '',
    @Query('customer_id') customerId?: string,
    @Query('limit') limit?: string,
  ) {
    return this.manualOrderService.searchProducts(
      q,
      customerId,
      Number(limit) || 8,
    );
  }

  @Get('stats')
  getStats() {
    return this.manualOrderService.getStats();
  }

  @Post()
  create(@Body() dto: CreateManualOrderDto, @User() user: UserEntity) {
    return this.manualOrderService.create(dto, user);
  }

  @Get(':manual_order_code')
  findOne(@Param('manual_order_code') code: string) {
    return this.manualOrderService.getByCode(code);
  }

  @Patch(':manual_order_code')
  update(
    @Param('manual_order_code') code: string,
    @Body() dto: UpdateManualOrderDto,
    @User() user: UserEntity,
  ) {
    return this.manualOrderService.update(code, dto, user);
  }

  @Patch(':manual_order_code/submit')
  submit(@Param('manual_order_code') code: string, @User() user: UserEntity) {
    return this.manualOrderService.submit(code, user);
  }

  @Patch(':manual_order_code/void')
  void(@Param('manual_order_code') code: string, @User() user: UserEntity) {
    return this.manualOrderService.void(code, user);
  }

  @Get(':manual_order_code/invoice.pdf')
  async downloadInvoice(
    @Param('manual_order_code') code: string,
    @Res() res: Response,
  ) {
    const invoice = await this.manualOrderService.generateInvoicePdf(code);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${invoice.filename}"`,
    );
    res.setHeader('Content-Length', invoice.buffer.length);
    res.send(invoice.buffer);
  }
}
