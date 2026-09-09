import { Controller, Get, Param, Query, Res } from '@nestjs/common';

import { order_status } from '@prisma/client';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import {
  FilterParse,
  type FilterParseResult,
} from 'app/common/decorators/filter-parse.decorator';
import { Public } from 'app/common/decorators/public.decorator';
import { PaginatedResponse } from 'app/common/response';
import type { Response } from 'express';
import z from 'zod';
import { OrderInvoiceService } from '../services/order-invoice.service';
import { OrderService } from '../services/order.service';
import { resolveInvoicePdfFormat } from '../invoice/invoice.types';

@Controller('order')
export class OrderController {
  constructor(
    private readonly orderService: OrderService,
    private readonly orderInvoiceService: OrderInvoiceService,
  ) {}

  @Get('code/:order_code/invoice.pdf')
  async downloadCustomerInvoice(
    @Param('order_code') orderCode: string,
    @Query('format') format: string | undefined,
    @CurrentCustomerId() customerId: string,
    @Res() res: Response,
  ) {
    const invoice = await this.orderInvoiceService.generateCustomerInvoicePdf(
      orderCode,
      customerId,
      resolveInvoicePdfFormat(format),
    );

    this.sendInvoicePdf(res, invoice);
  }

  @Public()
  @Get(':order_code/invoice.pdf')
  async downloadInvoice(
    @Param('order_code') orderCode: string,
    @Query('token') token: string,
    @Query('format') format: string | undefined,
    @Res() res: Response,
  ) {
    const invoice = await this.orderInvoiceService.generateInvoicePdf(
      orderCode,
      token,
      resolveInvoicePdfFormat(format),
    );

    this.sendInvoicePdf(res, invoice);
  }

  private sendInvoicePdf(
    res: Response,
    invoice: { filename: string; buffer: Buffer },
  ) {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${invoice.filename}"`,
    );
    res.setHeader('Content-Length', invoice.buffer.length);
    res.send(invoice.buffer);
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

  @Get('code/:order_code')
  findOneByCode(
    @Param('order_code') orderCode: string,
    @CurrentCustomerId() customerId: string,
  ) {
    return this.orderService.findOneByCode(orderCode, customerId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentCustomerId() customerId: string) {
    return this.orderService.findOne(id, customerId);
  }
}
