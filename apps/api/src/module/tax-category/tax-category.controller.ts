import { Body, Controller, Get, Post } from '@nestjs/common';
import { user_role } from '@prisma/client';
import { Public } from 'app/common/decorators/public.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
import { CreateTaxCategoryDto } from './dto/tax-category.dto';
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
  @Post()
  create(@Body() dto: CreateTaxCategoryDto) {
    return this.taxCategoryService.create(dto);
  }
}
