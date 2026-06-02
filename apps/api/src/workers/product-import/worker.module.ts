import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  appConfig,
  bullConfig,
  bullConfigFactory,
  clientConfig,
  databaseConfig,
  emailConfig,
  invoiceConfig,
  jobsConfig,
  jwtConfig,
  rateLimitConfig,
  redisConfig,
  storageConfig,
  telegramConfig,
  validateEnv,
} from 'app/config';
import { ProductImportCoreModule } from 'app/module/product-import/product-import.module';
import { ProductImportProcessor } from 'app/module/product-import/product-import.processor';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      expandVariables: true,
      envFilePath: [`.env.${process.env.NODE_ENV || 'development'}`],
      validate: validateEnv,
      load: [
        appConfig,
        databaseConfig,
        emailConfig,
        invoiceConfig,
        jobsConfig,
        jwtConfig,
        rateLimitConfig,
        bullConfig,
        redisConfig,
        storageConfig,
        clientConfig,
        telegramConfig,
      ],
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: bullConfigFactory,
    }),
    ProductImportCoreModule,
  ],
  providers: [ProductImportProcessor],
})
export class ProductImportWorkerModule {}
