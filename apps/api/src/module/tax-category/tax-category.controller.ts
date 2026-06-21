import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { Permission } from 'app/common/authorization/permission.constants';
import { RequirePermissions } from 'app/common/decorators/permissions.decorator';
import { Public } from 'app/common/decorators/public.decorator';
import {
  CreateTaxCategoryDto,
  UpdateTaxCategoryDto,
} from './dto/tax-category.dto';
import { TaxCategoryService } from './tax-category.service';

@Controller('tax-categories')
export class TaxCategoryController {
  constructor(private readonly taxCategoryService: TaxCategoryService) {}

  @Public()
  @Get()
  listActive() {
    return this.taxCategoryService.listActive();
  }

  @RequirePermissions(Permission.TAX_CATEGORY_AUDIT)
  @Get('admin/audit')
  getProductionAudit() {
    return this.taxCategoryService.getProductionAudit();
  }

  @RequirePermissions(Permission.TAX_CATEGORY_READ)
  @Get('admin')
  listAll() {
    return this.taxCategoryService.listAll();
  }

  @RequirePermissions(Permission.TAX_CATEGORY_READ)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.taxCategoryService.findOne(id);
  }

  @RequirePermissions(Permission.TAX_CATEGORY_CREATE)
  @Post()
  create(@Body() dto: CreateTaxCategoryDto) {
    return this.taxCategoryService.create(dto);
  }

  @RequirePermissions(Permission.TAX_CATEGORY_UPDATE)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTaxCategoryDto) {
    return this.taxCategoryService.update(id, dto);
  }
}
