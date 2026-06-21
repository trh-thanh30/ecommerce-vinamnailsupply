import {
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { type User as UserEntity } from '@prisma/client';
import { Permission } from 'app/common/authorization/permission.constants';
import { RequirePermissions } from 'app/common/decorators/permissions.decorator';
import { ListAssetsDto } from 'app/module/assets/dto/list-assets.dto';
import { User } from 'app/common/decorators/user.decorator';
import { JwtAuthGuard } from 'app/common/guards/jwt-auth.guard';
import { type Response } from 'express';
import { AssetsService } from './assets.service';
import { UploadAssetDto } from './dto/upload-asset.dto';
import { Public } from 'app/common/decorators/public.decorator';

@Controller('assets')
@UseGuards(JwtAuthGuard)
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  /**
   * Upload a file
   */
  @Post('upload')
  @RequirePermissions(Permission.ASSET_UPLOAD)
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @User() user: UserEntity,
    @UploadedFile() file: Express.Multer.File,
    @Query() dto: UploadAssetDto,
  ) {
    return this.assetsService.uploadFile(user, file, dto);
  }

  @Public()
  @Get('thumbnail')
  async findAllThumbnail() {
    return this.assetsService.listAssetsThumbnail();
  }

  /**
   * Get asset metadata
   */
  @Get(':id')
  @RequirePermissions(Permission.ASSET_READ)
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.assetsService.getAsset(id);
  }

  /**
   * List all assets (Admin only)
   */
  @Get()
  @RequirePermissions(Permission.ASSET_LIST)
  async findAll(@Query() dto: ListAssetsDto) {
    return this.assetsService.listAssets(dto);
  }

  /**
   * Delete an asset
   */
  @Delete(':id')
  @RequirePermissions(Permission.ASSET_DELETE)
  async remove(
    @User() user: UserEntity,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.assetsService.deleteAsset(id, user);
  }
}
