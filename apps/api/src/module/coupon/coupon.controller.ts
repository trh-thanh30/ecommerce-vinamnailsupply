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
import { Roles } from 'app/common/decorators/roles.decorator';
import { user_role } from '@prisma/client';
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

  @Roles([user_role.ADMIN])
  @Post()
  create(@Body() createCouponDto: CreateCouponDto) {
    return this.couponService.create(createCouponDto);
  }

  @Roles([user_role.ADMIN])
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

  @Roles([user_role.ADMIN])
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.couponService.findOne(id);
  }

  @Roles([user_role.ADMIN])
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateCouponDto: UpdateCouponDto) {
    return this.couponService.update(id, updateCouponDto);
  }

  @Roles([user_role.ADMIN])
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.couponService.hardRemove(id);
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
