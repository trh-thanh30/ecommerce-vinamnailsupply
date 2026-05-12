import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { type User, user_role } from '@prisma/client';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import { OptionalAuth } from 'app/common/decorators/option-auth.decorator';
import { Public } from 'app/common/decorators/public.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
import { User as CurrentUser } from 'app/common/decorators/user.decorator';
import { JwtAuthGuard } from 'app/common/guards/jwt-auth.guard';
import { RolesGuard } from 'app/common/guards/roles.guard';
import { CreateReviewDto } from './dto/create-review.dto';
import { ListAdminReviewsDto } from './dto/list-admin-reviews.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewService } from './review.service';

@ApiTags('Review')
@Controller('review')
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a product review' })
  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileFieldsInterceptor([{ name: 'images', maxCount: 5 }]))
  create(
    @CurrentCustomerId() customerId: string,
    @CurrentUser() user: User,
    @Body() createReviewDto: CreateReviewDto,
    @UploadedFiles()
    files: {
      images?: Express.Multer.File[];
    },
  ) {
    return this.reviewService.create(customerId, user, createReviewDto, files);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check whether an order item can be reviewed' })
  @ApiParam({ name: 'orderItemId', description: 'Order item id' })
  @Get('can-review/:orderItemId')
  @UseGuards(JwtAuthGuard)
  canReview(
    @CurrentCustomerId() customerId: string,
    @Param('orderItemId') orderItemId: string,
  ) {
    return this.reviewService.canReview(customerId, orderItemId);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update an existing review' })
  @ApiParam({ name: 'id', description: 'Review id' })
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileFieldsInterceptor([{ name: 'images', maxCount: 5 }]))
  update(
    @CurrentCustomerId() customerId: string,
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() updateReviewDto: UpdateReviewDto,
    @UploadedFiles()
    files: {
      images?: Express.Multer.File[];
    },
  ) {
    return this.reviewService.update(
      customerId,
      user,
      id,
      updateReviewDto,
      files,
    );
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: list all reviews' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'rating', required: false, type: Number })
  @ApiQuery({ name: 'is_approved', required: false, type: Boolean })
  @ApiQuery({ name: 'is_verified', required: false, type: Boolean })
  @ApiQuery({ name: 'product_id', required: false, type: String })
  @ApiQuery({ name: 'customer_id', required: false, type: String })
  @ApiQuery({
    name: 'sort_by',
    required: false,
    enum: ['created_at', 'updated_at', 'rating'],
  })
  @ApiQuery({ name: 'sort', required: false, enum: ['asc', 'desc'] })
  @Get('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([user_role.ADMIN, user_role.STAFF])
  findAllAdmin(@Query() query: ListAdminReviewsDto) {
    return this.reviewService.findAllAdmin(query);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: get review detail' })
  @ApiParam({ name: 'id', description: 'Review id' })
  @Get('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([user_role.ADMIN, user_role.STAFF])
  findOneAdmin(@Param('id') id: string) {
    return this.reviewService.findOneAdmin(id);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: remove a review from storefront' })
  @ApiParam({ name: 'id', description: 'Review id' })
  @Patch('admin/:id/remove')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([user_role.ADMIN])
  removeFromStorefront(@Param('id') id: string) {
    return this.reviewService.removeFromStorefront(id);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: delete a review' })
  @ApiParam({ name: 'id', description: 'Review id' })
  @Delete('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([user_role.ADMIN])
  removeAdmin(@Param('id') id: string) {
    return this.reviewService.remove(id);
  }

  @ApiOperation({ summary: 'Get reviews for a product' })
  @ApiParam({ name: 'productId', description: 'Product id' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'rating', required: false, type: Number })
  @ApiQuery({
    name: 'sort_by',
    required: false,
    enum: ['created_at', 'rating'],
  })
  @ApiQuery({
    name: 'sort',
    required: false,
    enum: ['asc', 'desc'],
  })
  @OptionalAuth()
  @Get('product/:productId')
  findAllByProduct(
    @Param('productId') productId: string,
    @CurrentUser() user?: User,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('rating') rating?: string,
    @Query('sort_by') sortBy?: 'created_at' | 'rating',
    @Query('sort') sort?: 'asc' | 'desc',
  ) {
    return this.reviewService.findByProduct(
      productId,
      page ? +page : 1,
      limit ? +limit : 10,
      {
        rating: rating ? +rating : undefined,
        sort_by: sortBy,
        sort,
      },
      user?.id,
    );
  }

  @ApiOperation({ summary: 'Get aggregated review stats for a product' })
  @ApiParam({ name: 'productId', description: 'Product id' })
  @Public()
  @Get('product/:productId/stats')
  getStats(@Param('productId') productId: string) {
    return this.reviewService.getStats(productId);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Approve a review' })
  @ApiParam({ name: 'id', description: 'Review id' })
  @Patch(':id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([user_role.ADMIN])
  approve(@Param('id') id: string) {
    return this.reviewService.approve(id);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a review' })
  @ApiParam({ name: 'id', description: 'Review id' })
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([user_role.ADMIN])
  remove(@Param('id') id: string) {
    return this.reviewService.remove(id);
  }
}
