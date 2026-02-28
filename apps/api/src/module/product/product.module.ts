import { Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { TagModule } from 'app/module/tag/tag.module';
import { AssetsModule } from '../assets/assets.module';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';
import { GenerateProductSkuUseCase } from './use-cases/generate-sku.use-case';

@Module({
  imports: [AssetsModule, TagModule],
  controllers: [ProductController],
  providers: [ProductService, PrismaService, GenerateProductSkuUseCase],
  exports: [ProductService, GenerateProductSkuUseCase],
})
export class ProductModule {}
