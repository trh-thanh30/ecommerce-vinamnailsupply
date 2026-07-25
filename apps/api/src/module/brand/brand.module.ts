import { Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AssetsModule } from '../assets/assets.module';
import { BrandController } from './brand.controller';
import { BrandService } from './brand.service';
import { ExportBrandsUseCase } from './use-cases/export-brands.use-case';

@Module({
  imports: [AssetsModule],
  controllers: [BrandController],
  providers: [BrandService, PrismaService, ExportBrandsUseCase],
  exports: [BrandService],
})
export class BrandModule {}
