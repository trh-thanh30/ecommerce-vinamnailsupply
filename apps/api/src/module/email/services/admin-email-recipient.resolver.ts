import { Injectable } from '@nestjs/common';
import { user_role, user_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

export type AdminEmailRecipient = {
  id: string;
  email: string;
};

@Injectable()
export class AdminEmailRecipientResolver {
  constructor(private readonly prisma: PrismaService) {}

  resolve(): Promise<AdminEmailRecipient[]> {
    return this.prisma.user.findMany({
      where: {
        role: user_role.ADMIN,
        status: user_status.ACTIVE,
      },
      select: {
        id: true,
        email: true,
      },
    });
  }
}
