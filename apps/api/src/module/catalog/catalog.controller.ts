import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { user_role } from '@prisma/client';
import { Roles } from 'common/decorators/roles.decorator';
import { CatalogService } from './catalog.service';

@ApiTags('Catalog')
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('search')
  @Roles([user_role.ADMIN, user_role.STAFF])
  @ApiOperation({ summary: 'Search catalog entities for admin quick search' })
  search(@Query('q') q: string, @Query('limit') limit?: string) {
    return this.catalogService.search(q || '', Number(limit) || 5);
  }
}
