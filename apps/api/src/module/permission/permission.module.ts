import { Module } from '@nestjs/common';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { PermissionRepository } from './permission.repository';
import { PermissionService } from './permission.service';

@Module({
  imports: [PrismaModule],
  providers: [PermissionRepository, PermissionService],
  exports: [PermissionService],
})
export class PermissionModule {}
