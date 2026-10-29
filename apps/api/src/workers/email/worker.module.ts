import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { validateEnv } from 'app/config/env.validation';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { RedisModule } from 'app/database/redis/redis.module';
import { VerificationSessionService } from 'module/auth/services/verification-session.service';
import { VerificationModule } from 'module/verification/verification.module';
import {
  appConfig,
  databaseConfig,
  emailConfig,
  jobsConfig,
  jwtConfig,
  rateLimitConfig,
  bullConfig,
  bullConfigFactory,
  redisConfig,
} from 'app/config';
import { EmailProcessor } from './worker.processor';
import { WorkerEmailService } from './services/worker.service';
import { AuthRecoveryProcessorService } from './services/auth-recovery.processor.service';
import { InvoiceEmailDeliveryTrackerService } from './services/invoice-email-delivery-tracker.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      expandVariables: true,
      envFilePath: [`.env.${process.env.NODE_ENV || 'development'}`],
      // validate with Zod
      validate: validateEnv, // use Zod to validate and type
      load: [
        appConfig,
        databaseConfig,
        emailConfig,
        jobsConfig,
        jwtConfig,
        rateLimitConfig,
        bullConfig,
        redisConfig,
      ],
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: bullConfigFactory,
    }),
    BullModule.registerQueue({ name: 'email' }),
    PrismaModule,
    RedisModule,
    VerificationModule,
  ],
  providers: [
    EmailProcessor,
    WorkerEmailService,
    AuthRecoveryProcessorService,
    InvoiceEmailDeliveryTrackerService,
    VerificationSessionService,
  ],
})
export class WorkerModule {}
