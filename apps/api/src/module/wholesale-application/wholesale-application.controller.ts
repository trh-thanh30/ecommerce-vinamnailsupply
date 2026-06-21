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
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { type Customer, type User } from '@prisma/client';
import { Permission } from 'app/common/authorization/permission.constants';
import { CurrentCustomer } from 'common/decorators/customer.decorator';
import { OptionalAuth } from 'common/decorators/option-auth.decorator';
import { RequirePermissions } from 'common/decorators/permissions.decorator';
import { User as CurrentUser } from 'common/decorators/user.decorator';
import { CreateWholesaleApplicationDto } from './dto/create-wholesale-application.dto';
import { ListWholesaleApplicationsDto } from './dto/list-wholesale-applications.dto';
import { ReviewWholesaleApplicationDto } from './dto/review-wholesale-application.dto';
import { WholesaleApplicationService } from './wholesale-application.service';

@ApiTags('Wholesale Applications')
@Controller('wholesale-applications')
export class WholesaleApplicationController {
  constructor(
    private readonly wholesaleApplicationService: WholesaleApplicationService,
  ) {}

  @OptionalAuth()
  @Post()
  @ApiOperation({ summary: 'Submit a wholesale business application' })
  create(
    @Body() dto: CreateWholesaleApplicationDto,
    @CurrentUser() user?: User,
    @CurrentCustomer() customer?: Customer,
  ) {
    return this.wholesaleApplicationService.create(dto, user, customer);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: list wholesale applications' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
  })
  @ApiQuery({ name: 'customer_id', required: false, type: String })
  @ApiQuery({
    name: 'sort_by',
    required: false,
    enum: ['created_at', 'updated_at', 'status', 'business_name', 'email'],
  })
  @ApiQuery({ name: 'sort', required: false, enum: ['asc', 'desc'] })
  @Get('admin')
  @RequirePermissions(Permission.WHOLESALE_APPLICATION_READ)
  findAllAdmin(@Query() query: ListWholesaleApplicationsDto) {
    return this.wholesaleApplicationService.findAllAdmin(query);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: get wholesale application detail' })
  @ApiParam({ name: 'id', description: 'Wholesale application id' })
  @Get('admin/:id')
  @RequirePermissions(Permission.WHOLESALE_APPLICATION_READ)
  findOneAdmin(@Param('id') id: string) {
    return this.wholesaleApplicationService.findOneAdmin(id);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: approve wholesale application' })
  @ApiParam({ name: 'id', description: 'Wholesale application id' })
  @Patch('admin/:id/approve')
  @RequirePermissions(Permission.WHOLESALE_APPLICATION_REVIEW)
  approve(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() dto: ReviewWholesaleApplicationDto,
  ) {
    return this.wholesaleApplicationService.approve(id, user, dto);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: reject wholesale application' })
  @ApiParam({ name: 'id', description: 'Wholesale application id' })
  @Patch('admin/:id/reject')
  @RequirePermissions(Permission.WHOLESALE_APPLICATION_REVIEW)
  reject(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() dto: ReviewWholesaleApplicationDto,
  ) {
    return this.wholesaleApplicationService.reject(id, user, dto);
  }
}
