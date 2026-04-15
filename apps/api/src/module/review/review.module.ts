import { Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AuthTokenService } from 'app/module/auth/service/auth-token.service';
import { AssetsModule } from '../assets/assets.module';
import { ReviewController } from './review.controller';
import { ReviewService } from './review.service';

@Module({
  imports: [AssetsModule],
  controllers: [ReviewController],
  providers: [ReviewService, PrismaService, AuthTokenService],
  exports: [ReviewService],
})
export class ReviewModule {}
