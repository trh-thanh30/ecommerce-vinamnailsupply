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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { user_role } from '@prisma/client';
import { Roles } from 'common/decorators/roles.decorator';
import {
  CommitProductImportDto,
  UpdateProductImportCategoryMappingDto,
  UpdateProductImportItemDto,
  UpdateProductImportMappingDto,
  UpdateProductImportSelectionDto,
} from './dto/product-import.dto';
import { ProductImportService } from './product-import.service';

@ApiTags('Product Import')
@Controller('product-import')
@Roles([user_role.ADMIN, user_role.STAFF])
export class ProductImportController {
  constructor(private readonly productImportService: ProductImportService) {}

  @Post('sessions')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({
    summary: 'Create a product import session from an Excel file',
  })
  createSession(@UploadedFile() file: Express.Multer.File) {
    return this.productImportService.createSession(file);
  }

  @Get('sessions/:id')
  @ApiOperation({ summary: 'Get product import session preview' })
  getSession(@Param('id') id: string) {
    return this.productImportService.getSession(id);
  }

  @Post('sessions/:id/mapping')
  @ApiOperation({ summary: 'Apply column mapping and rebuild preview' })
  updateMapping(
    @Param('id') id: string,
    @Body() dto: UpdateProductImportMappingDto,
  ) {
    return this.productImportService.updateMapping(id, dto);
  }

  @Patch('sessions/:id/items/:itemKey')
  @ApiOperation({ summary: 'Update draft item selection' })
  updateItem(
    @Param('id') id: string,
    @Param('itemKey') itemKey: string,
    @Body() dto: UpdateProductImportItemDto,
  ) {
    return this.productImportService.updateItem(id, itemKey, dto);
  }

  @Patch('sessions/:id/items-selection')
  @ApiOperation({ summary: 'Update draft item selection in bulk' })
  updateSelection(
    @Param('id') id: string,
    @Body() dto: UpdateProductImportSelectionDto,
  ) {
    return this.productImportService.updateSelection(id, dto);
  }

  @Patch('sessions/:id/category-mapping')
  @ApiOperation({ summary: 'Map an imported category path in bulk' })
  updateCategoryMapping(
    @Param('id') id: string,
    @Body() dto: UpdateProductImportCategoryMappingDto,
  ) {
    return this.productImportService.updateCategoryMapping(id, dto);
  }

  @Post('sessions/:id/commit')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Commit selected draft products to the catalog' })
  commit(@Param('id') id: string, @Body() dto: CommitProductImportDto) {
    return this.productImportService.commit(id, dto);
  }

  @Post('sessions/:id/cancel')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Cancel a queued or running product import session',
  })
  cancel(@Param('id') id: string) {
    return this.productImportService.cancel(id);
  }

  @Delete('sessions/:id')
  @ApiOperation({ summary: 'Delete product import session draft files' })
  deleteSession(@Param('id') id: string) {
    return this.productImportService.deleteSession(id);
  }
}
