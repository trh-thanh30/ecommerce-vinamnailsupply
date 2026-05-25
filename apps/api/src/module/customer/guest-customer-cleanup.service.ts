import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CustomerCleanupTelegramService } from './notifications/customer-cleanup-telegram.service';

const GUEST_CUSTOMER_TTL_DAYS = 7;

@Injectable()
export class GuestCustomerCleanupService {
  private readonly logger = new Logger(GuestCustomerCleanupService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly telegramService: CustomerCleanupTelegramService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM, {
    name: 'cleanupInactiveGuests',
    timeZone: process.env.TZ || 'Europe/London',
  })
  async cleanupInactiveGuests() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - GUEST_CUSTOMER_TTL_DAYS);

    try {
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

      this.logger.log(`Deleted ${result.count} inactive guest customers`);
      await this.notifyTelegram({
        status: 'success',
        deletedCount: result.count,
        cutoff,
      });
    } catch (error) {
      await this.notifyTelegram({
        status: 'failure',
        cutoff,
        error,
      });
      throw error;
    }
  }

  private async notifyTelegram(params: {
    status: 'success' | 'failure';
    deletedCount?: number;
    cutoff: Date;
    error?: unknown;
  }) {
    try {
      await this.telegramService.sendGuestCleanupResult(params);
    } catch (error) {
      this.logger.warn(
        `Guest cleanup Telegram notification failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
