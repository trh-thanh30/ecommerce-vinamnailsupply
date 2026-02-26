import { Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { TagController } from 'app/module/tag/tag.controller';
import { TagService } from 'app/module/tag/tag.service';

@Module({
  controllers: [TagController],
  providers: [TagService, PrismaService],
  exports: [TagService],
})
export class TagModule {}
