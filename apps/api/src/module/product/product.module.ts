import { Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AssetsModule } from '../assets/assets.module';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';

@Module({
  imports: [AssetsModule],
  controllers: [ProductController],
  providers: [ProductService, PrismaService],
  exports: [ProductService],
})
export class ProductModule {}
