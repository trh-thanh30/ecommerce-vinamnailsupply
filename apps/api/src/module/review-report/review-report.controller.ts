import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  type User,
  review_report_reason,
  review_report_status,
} from '@prisma/client';
import { Permission } from 'app/common/authorization/permission.constants';
import { RequirePermissions } from 'app/common/decorators/permissions.decorator';
import { User as CurrentUser } from 'app/common/decorators/user.decorator';
import { JwtAuthGuard } from 'app/common/guards/jwt-auth.guard';
import { CreateReviewReportDto } from './dto/create-review-report.dto';
import { ListReviewReportsDto } from './dto/list-review-reports.dto';
import { ResolveReviewReportDto } from './dto/resolve-review-report.dto';
import { ReviewReportService } from './review-report.service';

@ApiTags('Review Reports')
@Controller()
export class ReviewReportController {
  constructor(private readonly reviewReportService: ReviewReportService) {}

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Report a review for admin moderation' })
  @ApiParam({ name: 'id', description: 'Review id' })
  @Post('review/:id/report')
  @UseGuards(JwtAuthGuard)
  create(
    @CurrentUser() user: User,
    @Param('id') reviewId: string,
    @Body() dto: CreateReviewReportDto,
  ) {
    return this.reviewReportService.create(reviewId, user, dto);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: list review reports' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, enum: review_report_status })
  @ApiQuery({ name: 'reason', required: false, enum: review_report_reason })
  @ApiQuery({ name: 'review_id', required: false, type: String })
  @ApiQuery({ name: 'product_id', required: false, type: String })
  @ApiQuery({ name: 'reporter_user_id', required: false, type: String })
  @ApiQuery({
    name: 'sort_by',
    required: false,
    enum: ['created_at', 'updated_at', 'status'],
  })
  @ApiQuery({ name: 'sort', required: false, enum: ['asc', 'desc'] })
  @Get('review-reports/admin')
  @UseGuards(JwtAuthGuard)
  @RequirePermissions(Permission.REVIEW_REPORT_READ)
  findAllAdmin(@Query() query: ListReviewReportsDto) {
    return this.reviewReportService.findAllAdmin(query);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: get review report detail' })
  @ApiParam({ name: 'id', description: 'Review report id' })
  @Get('review-reports/admin/:id')
  @UseGuards(JwtAuthGuard)
  @RequirePermissions(Permission.REVIEW_REPORT_READ)
  findOneAdmin(@Param('id') id: string) {
    return this.reviewReportService.findOneAdmin(id);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: resolve a review report' })
  @ApiParam({ name: 'id', description: 'Review report id' })
  @Patch('review-reports/admin/:id/resolve')
  @UseGuards(JwtAuthGuard)
  @RequirePermissions(Permission.REVIEW_REPORT_RESOLVE)
  resolve(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() dto: ResolveReviewReportDto,
  ) {
    return this.reviewReportService.resolve(id, user, dto);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: reject a review report' })
  @ApiParam({ name: 'id', description: 'Review report id' })
  @Patch('review-reports/admin/:id/reject')
  @UseGuards(JwtAuthGuard)
  @RequirePermissions(Permission.REVIEW_REPORT_RESOLVE)
  reject(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() dto: ResolveReviewReportDto,
  ) {
    return this.reviewReportService.reject(id, user, dto);
  }
}
