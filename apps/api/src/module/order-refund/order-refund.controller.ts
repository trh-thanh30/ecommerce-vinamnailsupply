import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  order_refund_status,
  order_refund_type,
  user_role,
} from '@prisma/client';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
import { User as CurrentUser } from 'app/common/decorators/user.decorator';
import { PaginatedResponse } from 'app/common/response';
import type { User } from '@prisma/client';
import { FullRefundDto, PartialRefundDto } from './dto/order-refund.dto';
import { OrderRefundService } from './order-refund.service';

@Controller('order')
export class OrderRefundController {
  constructor(private readonly orderRefundService: OrderRefundService) {}

  @Get('admin/refunds')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async listAllRefundsAdmin(
    @Query('page') page = '1',
    @Query('limit') limit = '10',
    @Query('q') q?: string,
    @Query('status') status?: order_refund_status,
    @Query('refund_type') refund_type?: order_refund_type,
    @Query('sort_by')
    sort_by?: 'created_at' | 'refund_amount' | 'status' | 'refund_type',
    @Query('sort') sort?: 'asc' | 'desc',
  ) {
    const { data, pagination } = await this.orderRefundService.listAll({
      page: Number(page),
      limit: Number(limit),
      q,
      status,
      refund_type,
      sort_by,
      sort,
    });

    return PaginatedResponse.from(
      data,
      pagination.page,
      pagination.limit,
      pagination.total,
      'Refunds retrieved successfully',
    );
  }

  @Get('admin/refunds/stats')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async getRefundStatsAdmin() {
    return this.orderRefundService.getStats();
  }

  @Get('admin/refunds/:refund_ref')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async findRefundAdmin(@Param('refund_ref') refundRef: string) {
    return this.orderRefundService.findByIdOrCode(refundRef);
  }

  /**
   * Confirm a MANUAL_REVIEW refund (non-Stripe payments: COD, Bank Transfer).
   * Admin verifies offline payment was returned, then calls this endpoint.
   * Moves refund: MANUAL_REVIEW → COMPLETED, updates order/payment status.
   */
  @Patch('admin/refunds/:refund_id/confirm')
  @Roles([user_role.ADMIN])
  async confirmManualRefund(
    @Param('refund_id') refundId: string,
    @CurrentUser() user: User,
  ) {
    return this.orderRefundService.confirmManualRefund(refundId, user.id);
  }

  @Patch('admin/refunds/:refund_ref/retry-stripe')
  @Roles([user_role.ADMIN])
  async retryStripeRefund(@Param('refund_ref') refundRef: string) {
    return this.orderRefundService.retryStripeRefund(refundRef);
  }

  @Post('admin/:order_code/refund')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async fullRefundOutOfStock(
    @Param('order_code') orderCode: string,
    @Body() dto: FullRefundDto,
    @CurrentUser() user?: User,
  ) {
    return this.orderRefundService.fullOutOfStock(orderCode, dto, user?.id);
  }

  @Post('admin/:order_code/partial-refund')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async partialRefundOutOfStock(
    @Param('order_code') orderCode: string,
    @Body() dto: PartialRefundDto,
    @CurrentUser() user?: User,
  ) {
    return this.orderRefundService.partialOutOfStock(orderCode, dto, user?.id);
  }

  @Get('admin/:order_code/refunds')
  @Roles([user_role.ADMIN, user_role.STAFF])
  async listRefundsAdmin(@Param('order_code') orderCode: string) {
    return this.orderRefundService.listByOrderCode(orderCode);
  }

  @Get(':id/refunds')
  listRefunds(
    @Param('id') id: string,
    @CurrentCustomerId() customerId: string,
  ) {
    return this.orderRefundService.listForCustomer(id, customerId);
  }
}
