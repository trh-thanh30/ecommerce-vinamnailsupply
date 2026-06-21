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
import { Permission } from 'app/common/authorization/permission.constants';
import { RequirePermissions } from 'common/decorators/permissions.decorator';
import { CategoryImportService } from './category-import.service';
import {
  CommitCategoryImportDto,
  UpdateCategoryImportMappingDto,
  UpdateCategoryImportSelectionDto,
} from './dto/category-import.dto';

@ApiTags('Category Import')
@Controller('category-import')
@RequirePermissions(Permission.CATEGORY_IMPORT)
export class CategoryImportController {
  constructor(private readonly categoryImportService: CategoryImportService) {}

  @Post('sessions')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({
    summary: 'Create a category import session from an Excel file',
  })
  createSession(@UploadedFile() file: Express.Multer.File) {
    return this.categoryImportService.createSession(file);
  }

  @Get('sessions/:id')
  @ApiOperation({ summary: 'Get category import session preview' })
  getSession(@Param('id') id: string) {
    return this.categoryImportService.getSession(id);
  }

  @Post('sessions/:id/mapping')
  @ApiOperation({ summary: 'Apply column mapping and rebuild preview' })
  updateMapping(
    @Param('id') id: string,
    @Body() dto: UpdateCategoryImportMappingDto,
  ) {
    return this.categoryImportService.updateMapping(id, dto);
  }

  @Patch('sessions/:id/items-selection')
  @ApiOperation({ summary: 'Update draft item selection in bulk' })
  updateSelection(
    @Param('id') id: string,
    @Body() dto: UpdateCategoryImportSelectionDto,
  ) {
    return this.categoryImportService.updateSelection(id, dto);
  }

  @Post('sessions/:id/commit')
  @ApiOperation({ summary: 'Commit selected draft categories' })
  commit(@Param('id') id: string, @Body() dto: CommitCategoryImportDto) {
    return this.categoryImportService.commit(id, dto);
  }

  @Post('sessions/:id/cancel')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Cancel a queued or running category import session',
  })
  cancel(@Param('id') id: string) {
    return this.categoryImportService.cancel(id);
  }

  @Delete('sessions/:id')
  @ApiOperation({ summary: 'Delete category import session draft files' })
  deleteSession(@Param('id') id: string) {
    return this.categoryImportService.deleteSession(id);
  }
}
