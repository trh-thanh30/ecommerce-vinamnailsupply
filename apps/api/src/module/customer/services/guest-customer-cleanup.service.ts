import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Prisma } from '@prisma/client';
import { jobsConfig } from 'app/config';
import { RedisService } from 'app/database/redis/redis.service';
import { randomUUID } from 'node:crypto';
import { CustomerCleanupTelegramService } from '../notifications/customer-cleanup-telegram.service';
import { PrismaService } from 'app/database/prisma/prisma.service';

const GUEST_CUSTOMER_CLEANUP_LOCK_KEY = 'jobs:guest-customer-cleanup:lock';

@Injectable()
export class GuestCustomerCleanupService {
  private readonly logger = new Logger(GuestCustomerCleanupService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly telegramService: CustomerCleanupTelegramService,
    private readonly redisService: RedisService,
    @Inject(jobsConfig.KEY)
    private readonly jobsCfg: ConfigType<typeof jobsConfig>,
  ) {}

  @Cron(
    process.env.GUEST_CUSTOMER_CLEANUP_CRON ?? CronExpression.EVERY_DAY_AT_3AM,
    {
      name: 'cleanupInactiveGuests',
      timeZone: process.env.TZ || 'Asia/Ho_Chi_Minh',
    },
  )
  async cleanupInactiveGuests() {
    const config = this.jobsCfg.guestCustomerCleanup;
    if (!config.enabled) {
      this.logger.log('Guest customer cleanup skipped: disabled by config');
      return;
    }

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - config.ttlDays);

    const lockToken = await this.acquireCleanupLock(config.lockTtlSeconds);
    if (!lockToken) {
      this.logger.log('Guest customer cleanup skipped: lock already held');
      return;
    }

    try {
      const deletedCount = await this.deleteInactiveGuestsInBatches(
        cutoff,
        config.batchSize,
      );

      this.logger.log(`Deleted ${deletedCount} inactive guest customers`);
      await this.notifyTelegram({
        status: 'success',
        deletedCount,
        cutoff,
      });
    } catch (error) {
      await this.notifyTelegram({
        status: 'failure',
        cutoff,
        error,
      });
      throw error;
    } finally {
      await this.releaseCleanupLock(lockToken);
    }
  }

  private async deleteInactiveGuestsInBatches(cutoff: Date, batchSize: number) {
    let deletedCount = 0;

    while (true) {
      const where = this.buildCleanupWhere(cutoff);
      const customers = await this.prisma.customer.findMany({
        where,
        select: { id: true },
        orderBy: { created_at: 'asc' },
        take: batchSize,
      });

      if (customers.length === 0) {
        return deletedCount;
      }

      const result = await this.prisma.customer.deleteMany({
        where: {
          AND: [
            { id: { in: customers.map((customer) => customer.id) } },
            this.buildCleanupWhere(cutoff),
          ],
        },
      });

      deletedCount += result.count;
    }
  }

  private buildCleanupWhere(cutoff: Date): Prisma.CustomerWhereInput {
    return {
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
    };
  }

  private async acquireCleanupLock(lockTtlSeconds: number) {
    const token = randomUUID();
    const result = await this.redisService
      .getClient()
      .set(GUEST_CUSTOMER_CLEANUP_LOCK_KEY, token, 'EX', lockTtlSeconds, 'NX');

    return result === 'OK' ? token : null;
  }

  private async releaseCleanupLock(token: string) {
    try {
      await this.redisService.getClient().eval(
        `
          if redis.call("get", KEYS[1]) == ARGV[1] then
            return redis.call("del", KEYS[1])
          end
          return 0
        `,
        1,
        GUEST_CUSTOMER_CLEANUP_LOCK_KEY,
        token,
      );
    } catch (error) {
      this.logger.warn(
        `Guest cleanup lock release failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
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
