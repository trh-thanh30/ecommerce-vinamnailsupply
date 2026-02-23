import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { PrismaModule } from '../../database/prisma/prisma.module';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';
import { DatabaseHealthIndicator } from './indicators/database.health';
import { SystemHealthIndicator } from './indicators/system.health';

@Module({
  imports: [TerminusModule, PrismaModule],
  controllers: [HealthController],
  providers: [HealthService, DatabaseHealthIndicator, SystemHealthIndicator],
  exports: [HealthService],
})
export class HealthModule {}
