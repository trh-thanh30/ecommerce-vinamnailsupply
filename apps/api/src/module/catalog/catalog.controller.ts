import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Permission } from 'app/common/authorization/permission.constants';
import { RequirePermissions } from 'common/decorators/permissions.decorator';
import { CatalogService } from './catalog.service';

@ApiTags('Catalog')
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('search')
  @RequirePermissions(Permission.CATALOG_SEARCH)
  @ApiOperation({ summary: 'Search catalog entities for admin quick search' })
  search(@Query('q') q: string, @Query('limit') limit?: string) {
    return this.catalogService.search(q || '', Number(limit) || 5);
  }
}
