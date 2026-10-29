import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { jobsConfig } from 'app/config';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { RedisService } from 'app/database/redis/redis.service';
import { randomUUID } from 'node:crypto';
import { ProductImportCleanupTelegramService } from '../notifications/product-import-cleanup-telegram.service';
import { ProductImportSessionRepository } from '../session/product-import-session.repository';

const PRODUCT_IMPORT_CLEANUP_LOCK_KEY =
  'jobs:product-import-session-cleanup:lock';

@Injectable()
export class ProductImportCleanupService {
  private readonly logger = new Logger(ProductImportCleanupService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: ProductImportSessionRepository,
    private readonly redisService: RedisService,
    private readonly telegramService: ProductImportCleanupTelegramService,
    @Inject(jobsConfig.KEY)
    private readonly jobsCfg: ConfigType<typeof jobsConfig>,
  ) {}

  @Cron(
    process.env.PRODUCT_IMPORT_SESSION_CLEANUP_CRON ??
      CronExpression.EVERY_DAY_AT_MIDNIGHT,
    {
      name: 'cleanupProductImportSessions',
      timeZone: process.env.TZ || 'Asia/Ho_Chi_Minh',
    },
  )
  async cleanupSessions() {
    const config = this.jobsCfg.productImportSessionCleanup;
    if (!config.enabled) {
      this.logger.log(
        'Product import sessions cleanup skipped: disabled by config',
      );
      return;
    }

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - config.ttlDays);

    const lockToken = await this.acquireCleanupLock(config.lockTtlSeconds);
    if (!lockToken) {
      this.logger.log(
        'Product import sessions cleanup skipped: lock already held',
      );
      return;
    }

    try {
      const result = await this.deleteExpiredSessionsInBatches(
        cutoff,
        config.batchSize,
      );

      this.logger.log(
        `Successfully cleaned up ${result.deletedCount} expired product import sessions (${result.failedCount} failed)`,
      );
      await this.notifyTelegram({
        status: 'success',
        deletedCount: result.deletedCount,
        failedCount: result.failedCount,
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

  private async deleteExpiredSessionsInBatches(
    cutoff: Date,
    batchSize: number,
  ) {
    let deletedCount = 0;
    let failedCount = 0;

    while (true) {
      const expiredSessions = await this.prisma.importSession.findMany({
        where: {
          type: 'product',
          updated_at: { lt: cutoff },
        },
        select: {
          id: true,
        },
        orderBy: { updated_at: 'asc' },
        take: batchSize,
      });

      if (expiredSessions.length === 0) {
        return { deletedCount, failedCount };
      }

      for (const session of expiredSessions) {
        try {
          await this.repository.deleteSession(session.id);
          deletedCount += 1;
        } catch (error) {
          failedCount += 1;
          this.logger.error(
            `Failed to delete product import session ${session.id}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        }
      }
    }
  }

  private async acquireCleanupLock(lockTtlSeconds: number) {
    const token = randomUUID();
    const result = await this.redisService
      .getClient()
      .set(PRODUCT_IMPORT_CLEANUP_LOCK_KEY, token, 'EX', lockTtlSeconds, 'NX');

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
        PRODUCT_IMPORT_CLEANUP_LOCK_KEY,
        token,
      );
    } catch (error) {
      this.logger.warn(
        `Product import cleanup lock release failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  private async notifyTelegram(params: {
    status: 'success' | 'failure';
    deletedCount?: number;
    failedCount?: number;
    cutoff: Date;
    error?: unknown;
  }) {
    try {
      await this.telegramService.sendCleanupResult(params);
    } catch (error) {
      this.logger.warn(
        `Product import cleanup Telegram notification failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
