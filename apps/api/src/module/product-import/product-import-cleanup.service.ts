import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { ProductImportSessionRepository } from './repository/product-import-session.repository';

@Injectable()
export class ProductImportCleanupService {
  private readonly logger = new Logger(ProductImportCleanupService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: ProductImportSessionRepository,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT, {
    name: 'cleanupProductImportSessions',
    timeZone: process.env.TZ || 'Asia/Ho_Chi_Minh',
  })
  async cleanupSessions() {
    this.logger.log('Starting product import sessions cleanup task...');

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 7); // 7 days ago

    try {
      const expiredSessions = await this.prisma.productImportSession.findMany({
        where: {
          updated_at: { lt: cutoff },
        },
        select: {
          id: true,
        },
      });

      if (expiredSessions.length === 0) {
        this.logger.log('No expired product import sessions to cleanup');
        return;
      }

      this.logger.log(
        `Found ${expiredSessions.length} expired product import sessions`,
      );

      let successCount = 0;
      for (const session of expiredSessions) {
        try {
          await this.repository.deleteSession(session.id);
          successCount++;
        } catch (error) {
          this.logger.error(
            `Failed to delete product import session ${session.id}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        }
      }

      this.logger.log(
        `Successfully cleaned up ${successCount}/${expiredSessions.length} expired product import sessions`,
      );
    } catch (error) {
      this.logger.error(
        `Product import sessions cleanup failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
