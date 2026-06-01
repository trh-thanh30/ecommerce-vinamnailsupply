import { Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { BrandController } from './brand.controller';
import { BrandService } from './brand.service';
import { ExportBrandsUseCase } from './use-cases/export-brands.use-case';

@Module({
  controllers: [BrandController],
  providers: [BrandService, PrismaService, ExportBrandsUseCase],
  exports: [BrandService],
})
export class BrandModule {}
