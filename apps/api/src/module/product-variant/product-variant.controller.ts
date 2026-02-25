import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { user_role } from '@prisma/client';
import { Public } from 'common/decorators/public.decorator';
import { Roles } from 'common/decorators/roles.decorator';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto';
import { ProductVariantService } from './product-variant.service';

@ApiTags('Product Variants')
@Controller('product-variants')
export class ProductVariantController {
  constructor(private readonly variantService: ProductVariantService) {}

  @Post()
  @Roles([user_role.ADMIN, user_role.STAFF])
  @ApiOperation({ summary: 'Create a new product variant' })
  @ApiResponse({ status: 201, description: 'Variant created successfully' })
  create(@Body() createVariantDto: CreateProductVariantDto) {
    return this.variantService.create(createVariantDto);
  }

  @Get('product/:productId')
  @Public()
  @ApiOperation({ summary: 'List all variants for a product' })
  findAll(@Param('productId') productId: string) {
    return this.variantService.findAll(productId);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get variant by ID' })
  findOne(@Param('id') id: string) {
    return this.variantService.findOne(id);
  }

  @Patch(':id')
  @Roles([user_role.ADMIN, user_role.STAFF])
  @ApiOperation({ summary: 'Update a variant' })
  update(
    @Param('id') id: string,
    @Body() updateVariantDto: UpdateProductVariantDto,
  ) {
    return this.variantService.update(id, updateVariantDto);
  }

  @Delete(':id')
  @Roles([user_role.ADMIN])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a variant (soft delete)' })
  remove(@Param('id') id: string) {
    return this.variantService.remove(id);
  }
}
