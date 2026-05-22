import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { user_role } from '@prisma/client';
import { Public } from 'app/common/decorators/public.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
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

  @Roles([user_role.ADMIN, user_role.STAFF])
  @Get('admin/audit')
  getProductionAudit() {
    return this.taxCategoryService.getProductionAudit();
  }

  @Roles([user_role.ADMIN, user_role.STAFF])
  @Get('admin')
  listAll() {
    return this.taxCategoryService.listAll();
  }

  @Roles([user_role.ADMIN, user_role.STAFF])
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.taxCategoryService.findOne(id);
  }

  @Roles([user_role.ADMIN, user_role.STAFF])
  @Post()
  create(@Body() dto: CreateTaxCategoryDto) {
    return this.taxCategoryService.create(dto);
  }

  @Roles([user_role.ADMIN, user_role.STAFF])
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTaxCategoryDto) {
    return this.taxCategoryService.update(id, dto);
  }
}
