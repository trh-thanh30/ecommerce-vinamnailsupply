import { Injectable } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';

export interface PermissionOverride {
  permission_key: string;
  granted: boolean;
}

@Injectable()
export class PermissionRepository {
  constructor(private readonly prisma: PrismaService) {}

  findOverridesByUserId(userId: string): Promise<PermissionOverride[]> {
    return this.prisma.userPermission.findMany({
      where: { user_id: userId },
      select: { permission_key: true, granted: true },
    });
  }
}
