import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { CouponService } from './coupon.service';
import { CreateCouponDto, UpdateCouponDto } from './dto/coupon.dto';
import { Permission } from 'app/common/authorization/permission.constants';
import { RequirePermissions } from 'app/common/decorators/permissions.decorator';
import {
  FilterParse,
  type FilterParseResult,
} from 'app/common/decorators/filter-parse.decorator';
import z from 'zod';
import { PaginatedResponse } from 'app/common/response';
import { Public } from 'app/common/decorators/public.decorator';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';

@Controller('coupons')
export class CouponController {
  constructor(private readonly couponService: CouponService) {}

  @RequirePermissions(Permission.COUPON_CREATE)
  @Post()
  create(@Body() createCouponDto: CreateCouponDto) {
    return this.couponService.create(createCouponDto);
  }

  @RequirePermissions(Permission.COUPON_READ)
  @Get()
  async findAll(
    @FilterParse({
      allowPagination: true,
      allowSorting: true,
      allowGetBetweenDate: true,
      defaultSortBy: 'created_at',
      defaultSort: 'desc',
      allowedSortBy: ['created_at', 'code', 'name'],
      searchBy: ['name', 'code'],
      searchKey: 'q',
      schema: z.object({
        q: z.string().optional(),
      }),
    })
    query: FilterParseResult<any>,
  ) {
    const { data, pagination } = await this.couponService.findAll(
      query.prismaQuery,
    );
    return PaginatedResponse.from(
      data,
      query.page,
      query.limit,
      pagination.total,
      'Coupons retrieved successfully',
    );
  }

  @RequirePermissions(Permission.COUPON_READ)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.couponService.findOne(id);
  }

  @RequirePermissions(Permission.COUPON_UPDATE)
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateCouponDto: UpdateCouponDto) {
    return this.couponService.update(id, updateCouponDto);
  }

  @RequirePermissions(Permission.COUPON_DELETE)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.couponService.deactivate(id);
  }

  @Public()
  @Post('validate')
  validateCoupon(
    @Body()
    body: {
      code: string;
      subtotal: number;
      items: {
        product_id: string;
        category_id: string;
        total_price: number;
        quantity?: number;
      }[];
    },
    @CurrentCustomerId() customerId: string,
  ) {
    return this.couponService.validateCoupon(
      body.code,
      customerId,
      body.subtotal,
      body.items,
    );
  }
}
