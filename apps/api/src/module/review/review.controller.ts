import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { user_role } from '@prisma/client';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import { Public } from 'app/common/decorators/public.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
import { JwtAuthGuard } from 'app/common/guards/jwt-auth.guard';
import { RolesGuard } from 'app/common/guards/roles.guard';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewService } from './review.service';

@Controller('review')
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @CurrentCustomerId() customerId: string,
    @Body() createReviewDto: CreateReviewDto,
  ) {
    return this.reviewService.create(customerId, createReviewDto);
  }

  @Get('can-review/:orderItemId')
  @UseGuards(JwtAuthGuard)
  canReview(
    @CurrentCustomerId() customerId: string,
    @Param('orderItemId') orderItemId: string,
  ) {
    return this.reviewService.canReview(customerId, orderItemId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @CurrentCustomerId() customerId: string,
    @Param('id') id: string,
    @Body() updateReviewDto: UpdateReviewDto,
  ) {
    return this.reviewService.update(customerId, id, updateReviewDto);
  }

  @Public()
  @Get('product/:productId')
  findAllByProduct(
    @Param('productId') productId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.reviewService.findByProduct(
      productId,
      page ? +page : 1,
      limit ? +limit : 10,
    );
  }

  @Public()
  @Get('product/:productId/stats')
  getStats(@Param('productId') productId: string) {
    return this.reviewService.getStats(productId);
  }

  @Patch(':id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([user_role.ADMIN])
  approve(@Param('id') id: string) {
    return this.reviewService.approve(id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([user_role.ADMIN])
  remove(@Param('id') id: string) {
    return this.reviewService.remove(id);
  }
}
