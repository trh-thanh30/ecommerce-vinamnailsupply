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
  order_source,
  order_status,
  user_role,
  type User as UserEntity,
} from '@prisma/client';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import {
  FilterParse,
  type FilterParseResult,
} from 'app/common/decorators/filter-parse.decorator';
import { Public } from 'app/common/decorators/public.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
import { User } from 'app/common/decorators/user.decorator';
import { PaginatedResponse } from 'app/common/response';
import type { Response } from 'express';
import z from 'zod';
import { OrderAdminService } from './order-admin.service';
import { OrderInvoiceService } from './order-invoice.service';
import { OrderService } from './order.service';
import { CalculateAdminOrderShippingDto } from './dto/calculate-admin-order-shipping.dto';
import { ConfirmAdminOrderDto } from './dto/confirm-admin-order.dto';
import { CreateAdminOrderDto } from './dto/create-admin-order.dto';
import { UpdateOrderPaymentDto } from './dto/update-order-payment.dto';
import { UpdateOrderCustomerInfoDto } from './dto/update-order-customer-info.dto';
import { UpdateInvoiceNumberDto } from './dto/update-invoice-number.dto';

@Controller('order')
export class OrderController {
  constructor(
    private readonly orderService: OrderService,
    private readonly orderAdminService: OrderAdminService,
    private readonly orderInvoiceService: OrderInvoiceService,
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
      searchBy: [
        'order_code',
        'invoice_number',
        'receiver_name',
        'receiver_phone',
      ],
      searchKey: 'q',
      rangeFields: ['total_amount'],
      schema: z.object({
        q: z.string().optional(),
        order_code: z.string().optional(),
        status: z.nativeEnum(order_status).optional(),
        source: z.nativeEnum(order_source).optional(),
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

  @Get('admin/suggest/customers')
  @Roles([user_role.ADMIN, user_role.STAFF])
  suggestCustomers(@Query('q') q = '', @Query('limit') limit?: string) {
    return this.orderAdminService.searchCustomers(q, Number(limit) || 8);
  }

  @Get('admin/suggest/products')
  @Roles([user_role.ADMIN, user_role.STAFF])
  suggestProducts(
    @Query('q') q = '',
    @Query('customer_id') customerId?: string,
    @Query('limit') limit?: string,
  ) {
    return this.orderAdminService.searchProducts(
      q,
      customerId,
      Number(limit) || 8,
    );
  }

  @Post('admin')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async createAdminOrder(
    @Body() dto: CreateAdminOrderDto,
    @User() user: UserEntity,
  ) {
    return this.orderAdminService.create(dto, user);
  }

  @Post('admin/shipping-quote')
  @Roles([user_role.ADMIN, user_role.STAFF])
  calculateAdminOrderShipping(@Body() dto: CalculateAdminOrderShippingDto) {
    return this.orderAdminService.calculateShipping(dto);
  }

  @Patch('admin/:order_code/confirm')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async confirmAdminOrder(
    @Param('order_code') orderCode: string,
    @Body() dto: ConfirmAdminOrderDto,
  ) {
    return this.orderAdminService.confirm(orderCode, dto);
  }

  @Post('admin/:order_code/payment-link')
  @Roles([user_role.ADMIN, user_role.STAFF])
  createAdminOrderPaymentLink(@Param('order_code') orderCode: string) {
    return this.orderAdminService.createPaymentLink(orderCode);
  }

  @Get('admin/:order_code')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async findOneAdmin(@Param('order_code') order_code: string) {
    return this.orderAdminService.findOneByCode(order_code);
  }

  @Get('admin/:order_code/invoice.pdf')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async downloadInvoiceAdmin(
    @Param('order_code') orderCode: string,
    @Res() res: Response,
  ) {
    const invoice =
      await this.orderInvoiceService.generateAdminInvoicePdf(orderCode);

    this.sendInvoicePdf(res, invoice);
  }

  @Patch('admin/:order_code/status')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async updateStatus(
    @Param('order_code') order_code: string,
    @Body('status') status: order_status,
  ) {
    return this.orderAdminService.updateStatusByCode(order_code, status);
  }

  @Patch('admin/:order_code/payment')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async updatePayment(
    @Param('order_code') order_code: string,
    @Body() dto: UpdateOrderPaymentDto,
  ) {
    return this.orderAdminService.updatePaymentByCode(order_code, dto);
  }

  @Patch('admin/:order_code/customer-info')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async updateCustomerInfo(
    @Param('order_code') order_code: string,
    @Body() dto: UpdateOrderCustomerInfoDto,
  ) {
    return this.orderAdminService.updateCustomerInfoByCode(order_code, dto);
  }

  @Patch('admin/:order_code/invoice-number')
  @Roles([user_role.ADMIN])
  async updateInvoiceNumber(
    @Param('order_code') orderCode: string,
    @Body() dto: UpdateInvoiceNumberDto,
    @User() user: UserEntity,
  ) {
    return this.orderAdminService.updateInvoiceNumber(orderCode, dto, user);
  }

  @Post('admin/:order_code/send-confirmation-email')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async sendConfirmationEmail(@Param('order_code') order_code: string) {
    return this.orderAdminService.sendConfirmationEmailByCode(order_code);
  }

  @Get('code/:order_code/invoice.pdf')
  async downloadCustomerInvoice(
    @Param('order_code') orderCode: string,
    @CurrentCustomerId() customerId: string,
    @Res() res: Response,
  ) {
    const invoice = await this.orderInvoiceService.generateCustomerInvoicePdf(
      orderCode,
      customerId,
    );

    this.sendInvoicePdf(res, invoice);
  }

  @Public()
  @Get(':order_code/invoice.pdf')
  async downloadInvoice(
    @Param('order_code') orderCode: string,
    @Query('token') token: string,
    @Res() res: Response,
  ) {
    const invoice = await this.orderInvoiceService.generateInvoicePdf(
      orderCode,
      token,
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
