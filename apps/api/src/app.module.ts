import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { SentryModule } from '@sentry/nestjs/setup';
import { join } from 'node:path';

// config
import {
  appConfig,
  bullConfig,
  bullConfigFactory,
  clientConfig,
  cookieConfig,
  databaseConfig,
  emailConfig,
  invoiceConfig,
  jobsConfig,
  jwtConfig,
  rateLimitConfig,
  redisConfig,
  storageConfig,
  stripeConfig,
  telegramConfig,
  validateEnv,
} from './config';

// common
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { HttpLogInterceptor } from './common/interceptors/http-logger.interceptor';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { LoggerCoreModule, LoggerModule } from './common/logger';
import { ExcelTemplateModule } from './common/excel-template/excel-template.module';

// modules
import { MiddlewareConsumer, NestModule } from '@nestjs/common';
import { OptionalAuthGuard } from 'app/common/guards/optional-auth.guard';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { IdentityMiddleware } from './common/middleware/identity.middleware';
import { PrismaModule } from './database/prisma/prisma.module';
import { RedisModule } from './database/redis/redis.module';
import { AddressModule } from './module/address/address.module';
import { AssetsModule } from './module/assets/assets.module';
import { AuthModule } from './module/auth/auth.module';
import { BrandModule } from './module/brand/brand.module';
import { CartModule } from './module/cart/cart.module';
import { CatalogModule } from './module/catalog/catalog.module';
import { CategoryImportModule } from './module/category-import/category-import.module';
import { CategoryModule } from './module/category/category.module';
import { CommonModule } from './module/common/common.module';
import { CouponModule } from './module/coupon/coupon.module';
import { CustomerModule } from './module/customer/customer.module';
import { DashboardModule } from './module/dashboard/dashboard.module';
import { EmailModule } from './module/email/email.module';
import { HealthModule } from './module/health/health.module';
import { InventoryModule } from './module/inventory/inventory.module';
import { JobsModule } from './module/jobs/jobs.module';
import { LoyaltyModule } from './module/loyalty/loyalty.module';
import { NotificationModule } from './module/notification/notification.module';
import { OrderRefundModule } from './module/order-refund/order-refund.module';
import { OrderModule } from './module/order/order.module';
import { PaymentModule } from './module/payment/payment.module';
import { ProductVariantModule } from './module/product-variant/product-variant.module';
import { ProductImportModule } from './module/product-import/product-import.module';
import { ProductModule } from './module/product/product.module';
import { ReviewReportModule } from './module/review-report/review-report.module';
import { ReviewModule } from './module/review/review.module';
import { SettingsModule } from './module/settings/settings.module';
import { ShippingModule } from './module/shipping-fee/shipping-fee.module';
import { ShippingSettingModule } from './module/shipping-setting/shipping-setting.module';
import { TagModule } from './module/tag/tag.module';
import { TaxCategoryModule } from './module/tax-category/tax-category.module';
import { WebhookModule } from './module/webhook/webhook.module';
import { WholesaleApplicationModule } from './module/wholesale-application/wholesale-application.module';
import { WishlistModule } from './module/wishlist/wishlist.module';

const rootDir = join(__dirname, '..', '..', '..');
const envFile = `.env.${process.env.NODE_ENV || 'development'}`;
const envPath = join(rootDir, envFile);

@Module({
  imports: [
    SentryModule.forRoot(),
    // config
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      expandVariables: true,
      envFilePath: [envPath],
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
        stripeConfig,
        cookieConfig,
        clientConfig,
        telegramConfig,
      ],
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: bullConfigFactory,
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const throttlerConfig = config.get<{ ttl: number; limit: number }>(
          'throttler',
        );
        return [
          {
            name: 'default',
            ttl: (throttlerConfig?.ttl ?? 60) * 1000,
            limit: throttlerConfig?.limit ?? 10,
          },
          {
            // Auth endpoints override this named bucket with strict limits and
            // a hashed identifier tracker. Other routes effectively skip it.
            name: 'auth-identifier',
            ttl: (throttlerConfig?.ttl ?? 60) * 1000,
            limit: 1_000_000_000,
          },
        ];
      },
    }),
    LoggerCoreModule,
    LoggerModule.forFeature(['HTTP', 'DATABASE', 'APP', 'EMAIL']),
    ServeStaticModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        if (config.get<string>('storage.driver') === 'minio') {
          return [];
        }

        const storageRootDir =
          config.get<string>('storage.rootDir') ?? '/app/storage';
        const publicDirName =
          config.get<string>('storage.publicDirName') ?? 'public';

        return [
          {
            rootPath: join(storageRootDir, publicDirName),
            serveRoot: '/cdn',
            renderPath: '__cdn_disabled_spa_fallback__',
            serveStaticOptions: {
              index: false,
            },
          },
        ];
      },
    }),
    PrismaModule,
    RedisModule,
    EmailModule,
    AuthModule,
    ExcelTemplateModule,
    ScheduleModule.forRoot(),
    JobsModule,
    HealthModule,
    AssetsModule,
    CategoryModule,
    CategoryImportModule,
    BrandModule,
    ProductModule,
    ProductImportModule,
    ProductVariantModule,
    InventoryModule,
    TagModule,
    CustomerModule,
    CartModule,
    OrderRefundModule,
    OrderModule,
    PaymentModule,
    AddressModule,
    CouponModule,
    ShippingSettingModule,
    ShippingModule,
    CommonModule,
    WebhookModule,
    WishlistModule,
    ReviewModule,
    ReviewReportModule,
    DashboardModule,
    CatalogModule,
    NotificationModule,
    SettingsModule,
    LoyaltyModule,
    TaxCategoryModule,
    WholesaleApplicationModule,
  ],
  providers: [
    HttpLogInterceptor,
    ResponseInterceptor,
    AllExceptionsFilter,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: OptionalAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(IdentityMiddleware).forRoutes('*');
  }
}
