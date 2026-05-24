import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from 'app/database/prisma/prisma.service';

const GUEST_CUSTOMER_TTL_DAYS = 7;

@Injectable()
export class GuestCustomerCleanupService {
  private readonly logger = new Logger(GuestCustomerCleanupService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async cleanupInactiveGuests() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - GUEST_CUSTOMER_TTL_DAYS);

    const result = await this.prisma.customer.deleteMany({
      where: {
        is_guest: true,
        user_id: null,
        OR: [
          { last_seen_at: { lt: cutoff } },
          { last_seen_at: null, created_at: { lt: cutoff } },
        ],
        orders: { none: {} },
        reviews: { none: {} },
        coupon_usages: { none: {} },
        addresses: { none: {} },
        cart: null,
        wishlist: null,
        loyalty_ledgers: { none: {} },
        wholesale_applications: { none: {} },
      },
    });

    if (result.count > 0) {
      this.logger.log(`Deleted ${result.count} inactive guest customers`);
    }
  }
}
