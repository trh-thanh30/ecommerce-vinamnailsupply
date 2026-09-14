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
  Query,
  Res,
} from '@nestjs/common';
import {
  order_source,
  order_status,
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
import { CalculateAdminOrderShippingDto } from '../dto/calculate-admin-order-shipping.dto';
import { ConfirmAdminOrderDto } from '../dto/confirm-admin-order.dto';
import { CreateAdminOrderDto } from '../dto/create-admin-order.dto';
import { UpdateInvoiceNumberDto } from '../dto/update-invoice-number.dto';
import { UpdateOrderCustomerInfoDto } from '../dto/update-order-customer-info.dto';
import { UpdateOrderPaymentDto } from '../dto/update-order-payment.dto';
import { UpdateAdminOrderDto } from '../dto/update-admin-order.dto';
import { INVOICE_STATUS } from '../helpers/invoice-lifecycle';
import { OrderAdminService } from '../services/order-admin.service';
import { OrderInvoiceService } from '../services/order-invoice.service';
import { ProFormaInvoiceService } from '../services/pro-forma-invoice.service';
import { ORDER_CODE_PREFIX } from '../utils/order-code-prefix';
import { resolveInvoicePdfFormat } from '../invoice/invoice.types';

@Controller('order/admin')
export class OrderAdminController {
  constructor(
    private readonly orderAdminService: OrderAdminService,
    private readonly orderInvoiceService: OrderInvoiceService,
    private readonly proFormaInvoiceService: ProFormaInvoiceService,
  ) {}

  @Get('stats')
  @Roles([user_role.ADMIN, user_role.STAFF])
  getStats() {
    return this.orderAdminService.getStats();
  }

  @Get()
  @Roles([user_role.ADMIN, user_role.STAFF])
  async findAll(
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
        invoiceStatus: z.nativeEnum(INVOICE_STATUS).optional(),
        orderCodePrefix: z
          .enum([
            ORDER_CODE_PREFIX.STANDARD,
            ORDER_CODE_PREFIX.IN_STORE_CASH,
            ORDER_CODE_PREFIX.LEGACY_IN_STORE_CASH,
          ])
          .optional(),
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

  @Get('suggest/customers')
  @Roles([user_role.ADMIN, user_role.STAFF])
  suggestCustomers(@Query('q') q = '', @Query('limit') limit?: string) {
    return this.orderAdminService.searchCustomers(q, Number(limit) || 8);
  }

  @Get('suggest/products')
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

  @Post()
  @Roles([user_role.ADMIN, user_role.STAFF])
  create(@Body() dto: CreateAdminOrderDto, @User() user: UserEntity) {
    return this.orderAdminService.create(dto, user);
  }

  @Post('pro-forma.pdf')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async downloadProFormaInvoice(
    @Body() dto: CreateAdminOrderDto,
    @Query('format') format: string | undefined,
    @Res() res: Response,
  ) {
    const document = await this.proFormaInvoiceService.generatePdf(
      dto,
      resolveInvoicePdfFormat(format),
    );

    this.sendPdf(res, document);
  }

  @Post('shipping-quote')
  @Roles([user_role.ADMIN, user_role.STAFF])
  calculateShipping(@Body() dto: CalculateAdminOrderShippingDto) {
    return this.orderAdminService.calculateShipping(dto);
  }

  @Patch(':order_code/confirm')
  @Roles([user_role.ADMIN, user_role.STAFF])
  confirm(
    @Param('order_code') orderCode: string,
    @Body() dto: ConfirmAdminOrderDto,
  ) {
    return this.orderAdminService.confirm(orderCode, dto);
  }

  @Post(':order_code/payment-link')
  @Roles([user_role.ADMIN, user_role.STAFF])
  createPaymentLink(@Param('order_code') orderCode: string) {
    return this.orderAdminService.createPaymentLink(orderCode);
  }

  @Get(':order_code/edit')
  @Roles([user_role.ADMIN, user_role.STAFF])
  getEditDetail(@Param('order_code') orderCode: string) {
    return this.orderAdminService.getEditDetail(orderCode);
  }

  @Post(':order_code/edit-preview')
  @Roles([user_role.ADMIN, user_role.STAFF])
  previewEdit(
    @Param('order_code') orderCode: string,
    @Body() dto: UpdateAdminOrderDto,
  ) {
    return this.orderAdminService.previewEdit(orderCode, dto);
  }

  @Get(':order_code')
  @Roles([user_role.ADMIN, user_role.STAFF])
  findOne(@Param('order_code') orderCode: string) {
    return this.orderAdminService.findOneByCode(orderCode);
  }

  @Patch(':order_code')
  @Roles([user_role.ADMIN, user_role.STAFF])
  update(
    @Param('order_code') orderCode: string,
    @Body() dto: UpdateAdminOrderDto,
    @User() user: UserEntity,
  ) {
    return this.orderAdminService.update(orderCode, dto, user);
  }

  @Get(':order_code/invoice.pdf')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async downloadInvoice(
    @Param('order_code') orderCode: string,
    @Query('format') format: string | undefined,
    @Res() res: Response,
  ) {
    const invoice = await this.orderInvoiceService.generateAdminInvoicePdf(
      orderCode,
      resolveInvoicePdfFormat(format),
    );

    this.sendPdf(res, invoice);
  }

  @Patch(':order_code/status')
  @Roles([user_role.ADMIN, user_role.STAFF])
  updateStatus(
    @Param('order_code') orderCode: string,
    @Body('status') status: order_status,
  ) {
    return this.orderAdminService.updateStatusByCode(orderCode, status);
  }

  @Patch(':order_code/payment')
  @Roles([user_role.ADMIN, user_role.STAFF])
  updatePayment(
    @Param('order_code') orderCode: string,
    @Body() dto: UpdateOrderPaymentDto,
  ) {
    return this.orderAdminService.updatePaymentByCode(orderCode, dto);
  }

  @Patch(':order_code/customer-info')
  @Roles([user_role.ADMIN, user_role.STAFF])
  updateCustomerInfo(
    @Param('order_code') orderCode: string,
    @Body() dto: UpdateOrderCustomerInfoDto,
    @User() user: UserEntity,
  ) {
    return this.orderAdminService.updateCustomerInfoByCode(
      orderCode,
      dto,
      user,
    );
  }

  @Patch(':order_code/invoice-number')
  @Roles([user_role.ADMIN])
  updateInvoiceNumber(
    @Param('order_code') orderCode: string,
    @Body() dto: UpdateInvoiceNumberDto,
    @User() user: UserEntity,
  ) {
    return this.orderAdminService.updateInvoiceNumber(orderCode, dto, user);
  }

  @Post(':order_code/send-confirmation-email')
  @Roles([user_role.ADMIN, user_role.STAFF])
  sendConfirmationEmail(@Param('order_code') orderCode: string) {
    return this.orderAdminService.sendConfirmationEmailByCode(orderCode);
  }

  @Post(':order_code/send-invoice-email')
  @Roles([user_role.ADMIN, user_role.STAFF])
  sendInvoiceEmail(
    @Param('order_code') orderCode: string,
    @User() user: UserEntity,
  ) {
    return this.orderAdminService.sendInvoiceEmailByCode(orderCode, user);
  }

  @Delete(':order_code')
  @Roles([user_role.ADMIN])
  @HttpCode(HttpStatus.NO_CONTENT)
  hardDelete(@Param('order_code') orderCode: string) {
    return this.orderAdminService.hardDeleteByCode(orderCode);
  }

  private sendPdf(
    res: Response,
    document: { filename: string; buffer: Buffer },
  ) {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${document.filename}"`,
    );
    res.setHeader('Content-Length', document.buffer.length);
    res.send(document.buffer);
  }
}
